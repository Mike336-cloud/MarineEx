'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/site-shell';
import { MarineAiWidget } from '@/features/knowledge-hub/marine-ai-widget';

export default function MarineAiAssistantPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/knowledge-hub"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ocean-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Machinery Knowledge Hub
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-navy-900">
              Marine Engineering AI Assistant
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Educational RAG assistant grounded strictly in BlueHub&apos;s published machinery profiles,
              component records, and verified technical references.
            </p>
          </div>
          <Link
            href="/knowledge-hub/assistance"
            className="text-xs font-semibold text-ocean-700 hover:underline"
          >
            Need human specialist escalation? →
          </Link>
        </div>

        <MarineAiWidget />
      </div>
    </PublicShell>
  );
}

