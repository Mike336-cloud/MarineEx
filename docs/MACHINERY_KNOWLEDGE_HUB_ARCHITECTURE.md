# Machinery Knowledge Hub Architecture

## 1. System Context & Integration

The **Maritime & Industrial Machinery Knowledge Hub** is integrated directly inside the existing **Marinex / BlueHub** full-stack monorepo without splitting into a separate service or altering core marketplace workflows:

- **Shared Package (`packages/shared`)**: Defines domain enums (`MachineryKnowledgeStatus`, `KnowledgeLearningLevel`, `MachinerySectionType`, `MachineryResourceType`, `ResourceSourceAuthority`, `KnowledgeReviewDecision`, `TechnicalAssistanceStatus`), Zod validation DTOs, and explicit workflow state machines (`canTransitionMachineryStatus`, `canTransitionTechnicalAssistance`).
- **Database Package (`packages/database`)**: Houses PostgreSQL models in `packages/database/prisma/schema.prisma`, idempotent database migrations, and the initial 5-category / 27-machinery seed (`packages/database/prisma/machinery-seed.ts`).
- **REST API (`apps/api`)**: Adds three NestJS modules wired into `AppModule` under `/api/v1`:
  - `MachineryModule` (`/api/v1/machinery/*`)
  - `TechnicalAssistanceModule` (`/api/v1/technical-assistance/*`)
  - `MarineAiModule` (`/api/v1/marine-ai/ask`)
- **Frontend (`apps/web`)**: Adds public Knowledge Hub routes (`/knowledge-hub`, `/knowledge-hub/[id]`, `/knowledge-hub/resources`, `/knowledge-hub/assistant`, `/knowledge-hub/assistance`, `/knowledge-hub/contribute`) and the admin editorial CMS (`/admin/knowledge-hub`) using existing `PublicShell`, `DashboardShell`, `apiFetch`, and TanStack Query conventions.

---

## 2. Marine Engineering AI RAG Pipeline

The `MarineAiService` (`POST /api/v1/marine-ai/ask`) enforces a strict 5-stage Retrieval-Augmented Generation pipeline:

```text
Question -> Keyword & Machinery Retrieval -> Source & Status Validation -> LLM Synthesis / Grounded Fallback -> Citations & Safety Guardrail
```

1. **Safety Guardrail Pre-Check**: Prompts requesting safety-interlock bypasses, alarm disabling, emergency override steps, or fabricated unverified OEM tolerances/setpoints are intercepted immediately and answered with `mode: "safety-guardrail"` and a clear safety notice.
2. **Scoped Retrieval**: Queries PostgreSQL across `PUBLISHED` `Machinery`, `MachineryKnowledgeSection` (prioritising the requested `KnowledgeLearningLevel`: `BEGINNER`, `INTERMEDIATE`, or `ADVANCED`), `MachineryComponent`, and `VERIFIED` + `PUBLISHED` `MachineryResource` records. Draft and unverified submissions are excluded.
3. **Source Validation**: Ensures only reviewed and published platform content plus verified external references are supplied to synthesis.
4. **Synthesis Mode Selection**:
   - **OpenAI RAG (`mode: "openai-rag"`)**: When `OPENAI_API_KEY` is configured server-side (`process.env.OPENAI_API_KEY`), sends the system prompt and retrieved verified context only to OpenAI Chat Completions (`OPENAI_MODEL`, default `gpt-4o-mini`), never exposing API keys to the client browser.
   - **Grounded Retrieval (`mode: "grounded-retrieval"`)**: When `OPENAI_API_KEY` is unset, synthesises a structured explanation directly from retrieved verified sections, component definitions, and citations—zero external hallucination.
5. **Attribution & Boundaries**: Every answer returns structured `citations`, verified external `references`, `uncertaintyNotice`, and `safetyNotice`.

---

## 3. Editorial Governance & Security Boundaries

- **Contributor Isolation**: Authenticated contributors submitting via `POST /machinery/contribute` or `POST /machinery/:id/resources` always create `DRAFT` or `UNDER_REVIEW` entries. Unpublished drafts never appear in public `GET /machinery`, `GET /machinery/suggestions`, `GET /machinery/resources`, or `POST /marine-ai/ask` results.
- **Self-Approval Prevention**: `MachineryService.reviewMachinery` rejects review actions whenever `machinery.authorId === reviewer.id`.
- **Bulk Metadata Import Safety**: `POST /machinery/admin/bulk-import` is restricted to `ADMIN` and strictly imports entries as `DRAFT` with verification gaps logged in `missingFieldsNotes`.
- **Private Technical Assistance Privacy**: `TechnicalAssistanceService` enforces owner, assigned `TechnicalLiaison`, and `ADMIN` access checks on both list and detail endpoints, preventing cross-user leakage of private inquiries.

