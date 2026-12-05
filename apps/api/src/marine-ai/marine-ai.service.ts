import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  KnowledgeLearningLevel,
  MachineryKnowledgeStatus,
  VerificationStatus,
} from '@marinex/database';
import { AskMarineAiInput } from '@marinex/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface MarineAiCitation {
  machineryId: string;
  machineryName: string;
  slug: string;
  categoryName: string;
  sectionTitle: string;
  learningLevel: string;
  verificationNote: string;
}

export interface MarineAiReference {
  title: string;
  publisher: string;
  resourceType: string;
  sourceUrl: string;
  isOfficialManufacturer: boolean;
}

export interface MarineAiResponse {
  answer: string;
  learningLevel: KnowledgeLearningLevel;
  mode: 'openai-rag' | 'grounded-retrieval' | 'safety-guardrail';
  uncertaintyNotice: string;
  safetyNotice: string;
  citations: MarineAiCitation[];
  references: MarineAiReference[];
}

const UNSAFE_PATTERNS = [
  /bypass\s+(safety|interlock|trip|alarm|shutdown|relief\s+valve|limit\s+switch)/i,
  /override\s+(interlock|emergency|overspeed|low[- ]water)/i,
  /disable\s+(alarm|protection|safety|governor\s+trip|oil[- ]mist)/i,
  /give\s+(exact\s+)?(torque|clearance|pressure\s+limit|temperature\s+setpoint|startup\s+sequence)/i,
];

@Injectable()
export class MarineAiService {
  private readonly logger = new Logger(MarineAiService.name);

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private extractKeywords(question: string): string[] {
    const stopWords = new Set([
      'what',
      'does',
      'how',
      'when',
      'where',
      'which',
      'with',
      'from',
      'that',
      'this',
      'these',
      'those',
      'have',
      'between',
      'about',
      'explain',
      'difference',
      'major',
      'main',
      'components',
      'function',
      'purpose',
      'work',
      'works',
      'marine',
      'machinery',
    ]);
    return Array.from(
      new Set(
        question
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 3 && !stopWords.has(w)),
      ),
    ).slice(0, 8);
  }

  async ask(input: AskMarineAiInput): Promise<MarineAiResponse> {
    const safetyNotice =
      'Educational AI guidance only: Never treat AI responses as manufacturer operating instructions, statutory certification, or a substitute for an inspection by a qualified marine engineer.';

    // 1. Safety Guardrail Check
    if (UNSAFE_PATTERNS.some((rx) => rx.test(input.question))) {
      return {
        answer:
          'I cannot provide instructions to bypass safety interlocks, protective trips, emergency shutdowns, or provide unverified manufacturer operating limits and torque/pressure setpoints. For safety-critical parameters and live machinery procedures, consult the official manufacturer manual and an authorised qualified engineer.',
        learningLevel: input.learningLevel,
        mode: 'safety-guardrail',
        uncertaintyNotice:
          'Blocked by safety boundary: manufacturer-specific parameters and protective device modifications are restricted to official OEM documentation and qualified personnel.',
        safetyNotice,
        citations: [],
        references: [],
      };
    }

    // 2. Relevant Knowledge Retrieval (Published & Verified DB Records ONLY)
    const keywords = this.extractKeywords(input.question);

    let focusedComponent = null;
    if (input.componentId) {
      focusedComponent = await this.prisma.machineryComponent.findUnique({
        where: { id: input.componentId },
        include: { machinery: { select: { id: true, status: true, name: true } } },
      });
    }

    const targetMachineryId =
      input.machineryId ??
      (focusedComponent?.machinery.status === MachineryKnowledgeStatus.PUBLISHED
        ? focusedComponent.machinery.id
        : undefined);

    const machineryMatches = await this.prisma.machinery.findMany({
      where: {
        status: MachineryKnowledgeStatus.PUBLISHED,
        ...(targetMachineryId
          ? { id: targetMachineryId }
          : keywords.length > 0
            ? {
                OR: keywords.flatMap((kw) => [
                  { name: { contains: kw, mode: 'insensitive' as const } },
                  { summary: { contains: kw, mode: 'insensitive' as const } },
                  { subcategory: { contains: kw, mode: 'insensitive' as const } },
                  {
                    components: {
                      some: {
                        OR: [
                          { name: { contains: kw, mode: 'insensitive' as const } },
                          { purpose: { contains: kw, mode: 'insensitive' as const } },
                        ],
                      },
                    },
                  },
                ]),
              }
            : {}),
      },
      take: 4,
      include: {
        category: { select: { name: true } },
        manufacturer: { select: { name: true, isVerified: true } },
        components: { orderBy: { orderIndex: 'asc' }, take: 6 },
        sections: { orderBy: { orderIndex: 'asc' } },
        resources: {
          where: {
            status: MachineryKnowledgeStatus.PUBLISHED,
            verificationStatus: VerificationStatus.VERIFIED,
          },
          take: 5,
        },
      },
    });

    // 3. Source Validation
    if (machineryMatches.length === 0) {
      return {
        answer:
          'I could not find a published and verified machinery profile in the knowledge database matching your question yet. You can submit a Technical Assistance request so an authorised liaison can review your query and point you to credible manufacturer or training documentation.',
        learningLevel: input.learningLevel,
        mode: 'grounded-retrieval',
        uncertaintyNotice:
          'No published database profiles matched this query. Rather than guessing specifications, please refine your search or request Technical Assistance.',
        safetyNotice,
        citations: [],
        references: [],
      };
    }

    const citations: MarineAiCitation[] = [];
    const references: MarineAiReference[] = [];
    const seenRefUrls = new Set<string>();
    const contextChunks: string[] = [];

    for (const m of machineryMatches) {
      const preferredSections = m.sections.filter((s) => s.learningLevel === input.learningLevel);
      const selectedSections =
        preferredSections.length > 0 ? preferredSections : m.sections.slice(0, 3);

      const mfrText = m.manufacturer?.isVerified ? m.manufacturer.name : 'Not yet verified';
      contextChunks.push(
        `PROFILE: ${m.name} (Category: ${m.category.name} | Manufacturer: ${mfrText})\nSummary: ${m.summary}`,
      );

      if (m.components.length > 0) {
        contextChunks.push(
          `Components: ${m.components.map((c) => `${c.name} [${c.subsystem}]: ${c.purpose}`).join(' ; ')}`,
        );
      }

      for (const sec of selectedSections.slice(0, 3)) {
        contextChunks.push(`[${sec.learningLevel} - ${sec.title}]: ${sec.content}`);
        citations.push({
          machineryId: m.id,
          machineryName: m.name,
          slug: m.slug,
          categoryName: m.category.name,
          sectionTitle: sec.title,
          learningLevel: sec.learningLevel,
          verificationNote: sec.isGeneralEducational
            ? 'Verified General Educational Explanation'
            : 'Verified Technical Reference',
        });
      }

      for (const r of m.resources) {
        if (!seenRefUrls.has(r.sourceUrl)) {
          seenRefUrls.add(r.sourceUrl);
          references.push({
            title: r.title,
            publisher: r.publisher,
            resourceType: r.resourceType,
            sourceUrl: r.sourceUrl,
            isOfficialManufacturer: r.isOfficialManufacturer,
          });
        }
      }
    }

    if (focusedComponent) {
      contextChunks.unshift(
        `FOCUSED COMPONENT: ${focusedComponent.name} (${focusedComponent.subsystem}) — Purpose: ${focusedComponent.purpose}. Notes: ${focusedComponent.technicalNotes ?? 'None'}`,
      );
    }

    // 4. AI Generation via server-side OpenAI API if configured, else grounded retrieval synthesis
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (apiKey) {
      try {
        const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
        const systemPrompt = [
          'You are the Marine Engineering AI Assistant inside the Marinex / BlueHub Machinery Knowledge Hub.',
          `Respond tailored to the ${input.learningLevel} engineering learning level.`,
          'STRICT RULES:',
          '1. Base your answer strictly on the VERIFIED DATABASE CONTEXT provided below.',
          '2. Never invent manufacturer names, model numbers, torque/pressure/temperature limits, or URLs.',
          '3. Clearly distinguish general educational explanations from official manufacturer manuals.',
          '4. Never give unsafe repair instructions or suggest bypassing safety devices.',
          '5. If context lacks an exact detail, state that clearly and advise consulting the official OEM manual or a qualified engineer.',
        ].join('\n');

        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 650,
            messages: [
              { role: 'system', content: systemPrompt },
              {
                role: 'user',
                content: `VERIFIED DATABASE CONTEXT:\n${contextChunks.join('\n\n')}\n\nUSER QUESTION:\n${input.question}`,
              },
            ],
          }),
        });

        if (resp.ok) {
          const json = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = json.choices?.[0]?.message?.content?.trim();
          if (content) {
            return {
              answer: content,
              learningLevel: input.learningLevel,
              mode: 'openai-rag',
              uncertaintyNotice:
                'Response grounded strictly in verified Machinery Knowledge Hub database profiles; verify machine-specific limits in official OEM manuals.',
              safetyNotice,
              citations,
              references,
            };
          }
        }
      } catch (err) {
        this.logger.warn(
          `OpenAI API unavailable, falling back to grounded DB synthesis: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      }
    }

    // Deterministic grounded synthesis from verified DB records
    const primary = machineryMatches[0]!;
    const primarySections = primary.sections.filter(
      (s) => s.learningLevel === input.learningLevel,
    );
    const fallbackSections = primarySections.length > 0 ? primarySections : primary.sections;

    const parts: string[] = [];
    if (focusedComponent) {
      parts.push(
        `Component Focus — ${focusedComponent.name} (${focusedComponent.subsystem} on ${primary.name}): ${focusedComponent.purpose}${focusedComponent.technicalNotes ? ` (${focusedComponent.technicalNotes})` : ''}`,
      );
    }

    parts.push(
      `Based on the verified "${primary.name}" profile (${input.learningLevel.toLowerCase()} level): ${primary.summary}`,
    );

    if (fallbackSections[0]) {
      parts.push(fallbackSections[0].content);
    }

    if (primary.components.length > 0 && !focusedComponent) {
      parts.push(
        `Key components in this system include: ${primary.components
          .map((c) => `${c.name} (${c.purpose})`)
          .join('; ')}.`,
      );
    }

    if (machineryMatches.length > 1) {
      parts.push(
        `Related database profiles retrieved: ${machineryMatches
          .slice(1)
          .map((m) => `${m.name} (${m.summary})`)
          .join(' | ')}.`,
      );
    }

    return {
      answer: parts.join('\n\n'),
      learningLevel: input.learningLevel,
      mode: 'grounded-retrieval',
      uncertaintyNotice:
        'Synthesised directly from verified Machinery Knowledge Hub educational records. General engineering explanations do not replace manufacturer-specific manuals.',
      safetyNotice,
      citations,
      references,
    };
  }
}

