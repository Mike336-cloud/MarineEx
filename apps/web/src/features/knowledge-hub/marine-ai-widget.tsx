'use client';

import { useMutation } from '@tanstack/react-query';
import { Bot, BookOpen, ExternalLink, ShieldAlert, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, Card, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';
import { KnowledgeLevel, MarineAiResponseData } from './types';

interface MarineAiWidgetProps {
  machineryId?: string;
  machineryName?: string;
  components?: Array<{ id: string; name: string }>;
  defaultLevel?: KnowledgeLevel;
  compact?: boolean;
}

const SAMPLE_QUESTIONS = [
  'How does a marine turbocharger work?',
  'What are the major components of a marine boiler?',
  'Explain the difference between a windlass and a mooring winch',
  'What safety inspections apply to air compressors?',
];

export function MarineAiWidget({
  machineryId,
  machineryName,
  components = [],
  defaultLevel = 'BEGINNER',
  compact = false,
}: MarineAiWidgetProps) {
  const [question, setQuestion] = useState(
    machineryName ? `How does ${machineryName} work and what are its main subsystems?` : '',
  );
  const [learningLevel, setLearningLevel] = useState<KnowledgeLevel>(defaultLevel);
  const [componentId, setComponentId] = useState('');

  const askMutation = useMutation({
    mutationFn: () =>
      apiFetch<MarineAiResponseData>('/marine-ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          question,
          machineryId: machineryId || undefined,
          componentId: componentId || undefined,
          learningLevel,
        }),
      }),
  });

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean-50 px-3 py-1 text-xs font-semibold text-ocean-700">
            <Bot className="h-3.5 w-3.5" />
            Marine Engineering AI Assistant
          </span>
          <h2 className="mt-2 text-lg font-bold text-navy-900">
            {machineryName
              ? `Ask about ${machineryName}`
              : 'Ask Verified Maritime & Industrial Machinery Questions'}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Retrieval-augmented answers strictly grounded in verified BlueHub knowledge profiles,
            components, and official technical references.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-slate-50 p-1">
          {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as KnowledgeLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setLearningLevel(level)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                learningLevel === level
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {level.charAt(0) + level.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {!compact ? (
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuestion(q)}
              className="rounded-full border border-surface-border bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-ocean-400 hover:bg-ocean-50"
            >
              {q}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim().length >= 5) {
            askMutation.mutate();
          }
        }}
        className="space-y-3"
      >
        {components.length > 0 ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Focus Component (Optional)
            </label>
            <select
              value={componentId}
              onChange={(e) => setComponentId(e.target.value)}
              className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All components of {machineryName}</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <label htmlFor="marine-ai-question" className="mb-1 block text-xs font-medium text-slate-700">
            Technical Question
          </label>
          <textarea
            id="marine-ai-question"
            rows={compact ? 2 : 3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask how a machine operates, its major components, common faults, or routine inspection principles..."
            className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Educational support only — unsafe repair overrides and unverified OEM limits are refused.
          </p>
          <Button
            type="submit"
            disabled={askMutation.isPending || question.trim().length < 5}
          >
            <Sparkles className="h-4 w-4" />
            {askMutation.isPending ? 'Retrieving verified knowledge...' : 'Ask Marine AI'}
          </Button>
        </div>
      </form>

      {askMutation.isError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {askMutation.error instanceof Error
            ? askMutation.error.message
            : 'Unable to retrieve Marine Engineering AI answer right now.'}
        </div>
      ) : null}

      {askMutation.data ? (
        <div className="space-y-4 rounded-xl border border-surface-border bg-slate-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ocean-700">
              Response Mode: {askMutation.data.mode.replace('-', ' ')}
            </span>
            <StatusBadge status={askMutation.data.learningLevel} />
          </div>

          <div className="whitespace-pre-line text-sm leading-relaxed text-navy-900">
            {askMutation.data.answer}
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">Safety &amp; Engineering Boundary</p>
              <p className="mt-0.5">{askMutation.data.safetyNotice}</p>
              <p className="mt-1 text-amber-800">{askMutation.data.uncertaintyNotice}</p>
            </div>
          </div>

          {askMutation.data.citations.length > 0 ? (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                Verified Knowledge Citations
              </h3>
              <ul className="mt-2 space-y-2">
                {askMutation.data.citations.map((c, idx) => (
                  <li
                    key={`${c.machineryId}-${idx}`}
                    className="rounded-lg border border-surface-border bg-white p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/knowledge-hub/${c.slug}`}
                        className="font-semibold text-ocean-700 hover:underline"
                      >
                        {c.machineryName} — {c.sectionTitle}
                      </Link>
                      <span className="text-slate-500">{c.categoryName}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{c.verificationNote}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {askMutation.data.references.length > 0 ? (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Verified External Technical References
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {askMutation.data.references.map((r, idx) => (
                  <li key={`${r.sourceUrl}-${idx}`} className="flex items-center justify-between gap-2">
                    <a
                      href={r.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-ocean-700 hover:underline"
                    >
                      {r.title} ({r.publisher})
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-slate-500">{r.resourceType.replace(/_/g, ' ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

