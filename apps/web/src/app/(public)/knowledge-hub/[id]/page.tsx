'use client';

import { MARITIME_DISCLAIMER } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Layers,
  LifeBuoy,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { MachineryDiagram } from '@/features/knowledge-hub/machinery-diagram';
import { MarineAiWidget } from '@/features/knowledge-hub/marine-ai-widget';
import { KnowledgeLevel, MachineryDetail } from '@/features/knowledge-hub/types';
import { apiFetch } from '@/lib/api-client';

const SECTION_LABELS: Record<string, string> = {
  DESCRIPTION: 'Description & System Role',
  WORKING_PRINCIPLES: 'Working Principles',
  OPERATION: 'Operational Overview',
  MAINTENANCE: 'Inspection & Maintenance Concepts',
  FAULTS_DIAGNOSTICS: 'Common Faults & Diagnostics',
  SAFETY_LIMITATIONS: 'Safety & Regulatory Limitations',
  SKILLS_TRAINING: 'Skills & Training Context',
};

export default function MachineryDetailPage() {
  const params = useParams<{ id: string }>();
  const idOrSlug = params.id;
  const [level, setLevel] = useState<KnowledgeLevel>('BEGINNER');
  const [componentSearch, setComponentSearch] = useState('');

  const detailQuery = useQuery<MachineryDetail>({
    queryKey: ['machinery-detail', idOrSlug],
    queryFn: () => apiFetch<MachineryDetail>(`/machinery/${encodeURIComponent(idOrSlug)}`),
    enabled: Boolean(idOrSlug),
  });

  const item = detailQuery.data;

  const activeSections = useMemo(() => {
    if (!item) return [];
    const matching = item.sections.filter((s) => s.learningLevel === level);
    return matching.length > 0 ? matching : item.sections;
  }, [item, level]);

  const filteredComponents = useMemo(() => {
    if (!item) return [];
    const q = componentSearch.trim().toLowerCase();
    if (!q) return item.components;
    return item.components.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subsystem.toLowerCase().includes(q) ||
        c.purpose.toLowerCase().includes(q),
    );
  }, [item, componentSearch]);

  const tocItems = [
    { id: 'overview', label: '1. Overview & Verification' },
    { id: 'applications', label: '2. Industry Applications' },
    { id: 'principles', label: '3. Progressive Knowledge' },
    { id: 'diagram', label: '4. Conceptual System Diagram' },
    { id: 'components', label: '5. Major Components' },
    { id: 'safety', label: '6. Safety & OEM Boundary' },
    { id: 'resources', label: '7. Verified References' },
    { id: 'training', label: '8. Skills & Training' },
    { id: 'ai-assistant', label: '9. Marine AI Assistant' },
    { id: 'assistance', label: '10. Technical Assistance' },
  ];

  const latestVersion = item?.versions?.[0]?.versionNumber ?? 1;

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/knowledge-hub"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ocean-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Machinery Knowledge Hub
          </Link>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Link href="/knowledge-hub/resources" className="hover:text-navy-900">
              Resources Library
            </Link>
            <span>·</span>
            <Link href="/knowledge-hub/assistance" className="hover:text-navy-900">
              Request Assistance
            </Link>
          </div>
        </div>

        {detailQuery.isLoading ? (
          <LoadingState label="Loading machinery technical profile..." />
        ) : detailQuery.isError || !item ? (
          <ErrorState
            message={
              detailQuery.error instanceof Error
                ? detailQuery.error.message
                : 'Machinery profile could not be loaded.'
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-4">
            <aside className="lg:col-span-1 space-y-4">
              <Card className="sticky top-20 p-4 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Knowledge Sections
                  </p>
                  <nav className="mt-2 space-y-1.5 text-xs" aria-label="Machinery table of contents">
                    {tocItems.map((t) => (
                      <a
                        key={t.id}
                        href={`#${t.id}`}
                        className="block rounded-md px-2 py-1 text-slate-700 hover:bg-slate-100 hover:text-navy-900"
                      >
                        {t.label}
                      </a>
                    ))}
                  </nav>
                </div>

                <div className="border-t border-surface-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Learning Level
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as KnowledgeLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${
                          level === lvl
                            ? 'border-navy-900 bg-navy-900 text-white'
                            : 'border-surface-border bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lvl.charAt(0) + lvl.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </aside>

            <div className="lg:col-span-3 space-y-6">
              <Card className="p-6 space-y-4">
                <div id="overview" className="scroll-mt-24 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white">
                      Category {item.category.code} — {item.category.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <span className="text-xs text-slate-500">v{latestVersion}</span>
                    </div>
                  </div>

                  <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{item.name}</h1>
                  <p className="text-sm font-medium text-ocean-700">
                    {item.subcategory} · {item.classification}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-700">{item.summary}</p>

                  <div className="grid gap-3 pt-2 sm:grid-cols-3 text-xs">
                    <div className="rounded-lg border border-surface-border bg-slate-50 p-3">
                      <p className="text-slate-500">Manufacturer Verification</p>
                      <p className="mt-1 font-semibold text-navy-900">
                        {item.manufacturer?.name ?? 'Not yet verified'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-surface-border bg-slate-50 p-3">
                      <p className="text-slate-500">Verified Models</p>
                      <p className="mt-1 font-semibold text-navy-900">
                        {item.models.length > 0
                          ? item.models.map((m) => m.modelName).join(', ')
                          : item.modelSummary || 'Not yet verified'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-surface-border bg-slate-50 p-3">
                      <p className="text-slate-500">Editorial Review</p>
                      <p className="mt-1 font-semibold text-navy-900">
                        {item.reviewer?.fullName ?? 'Pending editorial sign-off'}
                      </p>
                    </div>
                  </div>

                  {item.verificationNotes ? (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-ocean-600 shrink-0" />
                      <span>{item.verificationNotes}</span>
                    </p>
                  ) : null}
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 id="applications" className="scroll-mt-24 text-lg font-bold text-navy-900 flex items-center gap-2">
                  <Layers className="h-5 w-5 text-ocean-600" />
                  Typical Environment &amp; Operational Applications
                </h2>
                <p className="rounded-lg border border-surface-border bg-slate-50 p-3 text-sm text-navy-900">
                  <strong>Typical Environment:</strong> {item.typicalEnvironment}
                </p>

                {item.applications.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {item.applications.map((app) => (
                      <div
                        key={app.id}
                        className="rounded-lg border border-surface-border bg-slate-50 p-4 text-sm"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-ocean-700">
                          {app.industrySector}
                        </p>
                        <p className="mt-1 font-semibold text-navy-900">{app.applicationTitle}</p>
                        <p className="mt-1 text-xs text-slate-600">{app.description}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    Detailed vessel and coastal facility deployment notes are being expanded under editorial review.
                  </p>
                )}
              </Card>

              <Card className="p-6 space-y-5">
                <div id="principles" className="scroll-mt-24 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-ocean-600" />
                      Technical Knowledge &amp; Operating Principles
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">
                      Progressive explanations tailored for Beginner, Intermediate, and Advanced learners.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-slate-50 p-1">
                    {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as KnowledgeLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                          level === lvl
                            ? 'bg-navy-900 text-white'
                            : 'text-slate-600 hover:text-navy-900'
                        }`}
                      >
                        {lvl.charAt(0) + lvl.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {activeSections.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No section records published yet for this learning level.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {activeSections.map((section) => (
                      <article
                        key={section.id}
                        className="rounded-xl border border-surface-border bg-slate-50 p-5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-ocean-700">
                            {SECTION_LABELS[section.sectionType] ?? section.sectionType}
                          </span>
                          <StatusBadge status={section.learningLevel} />
                        </div>
                        <h3 className="text-base font-bold text-navy-900">{section.title}</h3>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                          {section.content}
                        </p>
                        {section.engineeringNotes ? (
                          <p className="rounded-lg border border-ocean-200 bg-white p-2.5 text-xs text-slate-700">
                            <strong>Engineering Scope Note:</strong> {section.engineeringNotes}
                          </p>
                        ) : null}
                      </article>
                    ))}
                  </div>
                )}
              </Card>

              <div id="diagram" className="scroll-mt-24">
                <MachineryDiagram
                  machineryName={item.name}
                  categoryCode={item.category.code}
                  subsystemNames={item.components.map((c) => c.subsystem)}
                />
              </div>

              <Card className="p-6 space-y-4">
                <div id="components" className="scroll-mt-24 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                    <Wrench className="h-5 w-5 text-ocean-600" />
                    Major Components &amp; Subsystems ({item.components.length})
                  </h2>
                  <input
                    type="search"
                    value={componentSearch}
                    onChange={(e) => setComponentSearch(e.target.value)}
                    placeholder="Filter components..."
                    aria-label="Filter machinery components"
                    className="rounded-lg border border-surface-border px-3 py-1.5 text-xs"
                  />
                </div>

                {filteredComponents.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No indexed components match your current filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-surface-border text-slate-500">
                          <th className="py-2 pr-3 font-semibold">Component</th>
                          <th className="py-2 pr-3 font-semibold">Subsystem</th>
                          <th className="py-2 pr-3 font-semibold">Purpose</th>
                          <th className="py-2 font-semibold">Inspection &amp; Technical Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border">
                        {filteredComponents.map((c) => (
                          <tr key={c.id} className="align-top">
                            <td className="py-3 pr-3 font-semibold text-navy-900">
                              {c.name}
                              {c.diagramLabel ? (
                                <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                  {c.diagramLabel}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-3 pr-3 text-ocean-700">{c.subsystem}</td>
                            <td className="py-3 pr-3 text-slate-700">{c.purpose}</td>
                            <td className="py-3 text-slate-600">
                              {c.technicalNotes ?? 'Consult OEM manual for specific inspection thresholds.'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card className="p-6 space-y-3 border-amber-200 bg-amber-50/70">
                <h2 id="safety" className="scroll-mt-24 text-base font-bold text-amber-950 flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-amber-700" />
                  Safety, OEM Manual &amp; Regulatory Disclaimer
                </h2>
                <p className="text-sm leading-relaxed text-amber-900">
                  {MARITIME_DISCLAIMER} Educational summaries never replace manufacturer manuals,
                  class rules, flag-state inspections, or qualified marine engineers.
                </p>
                {item.missingFieldsNotes ? (
                  <p className="rounded-lg border border-amber-300 bg-white/80 p-3 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                    <span>
                      <strong>Verification Note:</strong> {item.missingFieldsNotes}
                    </span>
                  </p>
                ) : null}
              </Card>

              <Card className="p-6 space-y-4">
                <h2 id="resources" className="scroll-mt-24 text-lg font-bold text-navy-900">
                  Verified External Technical References ({item.resources.length})
                </h2>
                {item.resources.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No public external references have completed verification for this machinery profile yet.{' '}
                    <Link href="/knowledge-hub/contribute" className="font-medium text-ocean-700 hover:underline">
                      Submit a verifiable reference
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="space-y-3">
                    {item.resources.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-lg border border-surface-border bg-slate-50 p-4 text-sm space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-navy-900">{r.title}</span>
                          <StatusBadge status={r.verificationStatus} />
                        </div>
                        <p className="text-xs text-slate-600">
                          {r.publisher} · {r.resourceType.replace(/_/g, ' ')}
                          {r.publicationDate ? ` · ${r.publicationDate}` : ''} · {r.sourceAuthority.replace(/_/g, ' ')}
                        </p>
                        <a
                          href={r.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-700 hover:underline"
                        >
                          Open External Resource
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-6 space-y-4">
                <h2 id="training" className="scroll-mt-24 text-lg font-bold text-navy-900 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-ocean-600" />
                  Linked Maritime Skills &amp; Training Opportunities
                </h2>
                {item.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {item.skills.map((s) => (
                      <Link
                        key={s.id}
                        href={`/talent?search=${encodeURIComponent(s.skill.name)}`}
                        className="rounded-full border border-ocean-200 bg-ocean-50 px-3 py-1 text-xs font-medium text-ocean-800 hover:bg-ocean-100"
                      >
                        {s.skill.name}
                      </Link>
                    ))}
                  </div>
                ) : null}

                {item.trainingLinks.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {item.trainingLinks.map((tl) => (
                      <Link
                        key={tl.id}
                        href={`/training/${tl.trainingOpportunity.id}`}
                        className="rounded-lg border border-surface-border p-4 hover:bg-slate-50"
                      >
                        <p className="font-semibold text-navy-900">{tl.trainingOpportunity.title}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          {tl.trainingOpportunity.provider.organisation.name} ·{' '}
                          {tl.trainingOpportunity.location}
                        </p>
                        {tl.notes ? <p className="mt-1 text-xs text-ocean-700">{tl.notes}</p> : null}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    Explore general machinery workshops on the{' '}
                    <Link href="/training" className="font-medium text-ocean-700 hover:underline">
                      Training Opportunities directory
                    </Link>
                    .
                  </p>
                )}
              </Card>

              <div id="ai-assistant" className="scroll-mt-24">
                <MarineAiWidget
                  machineryId={item.id}
                  machineryName={item.name}
                  components={item.components.map((c) => ({ id: c.id, name: c.name }))}
                  defaultLevel={level}
                  compact
                />
              </div>

              <Card className="p-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center bg-navy-900 text-white">
                <div id="assistance" className="scroll-mt-24 space-y-1">
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <LifeBuoy className="h-5 w-5 text-sky-300" />
                    Need Specific OEM Documentation or Authorised Specialist Support?
                  </h2>
                  <p className="text-xs text-slate-200">
                    Submit a private Technical Assistance request routed to an authorised Marinex technical liaison.
                  </p>
                </div>
                <Link
                  href={`/knowledge-hub/assistance?machineryId=${encodeURIComponent(item.id)}&machineryName=${encodeURIComponent(item.name)}`}
                  className="shrink-0 rounded-lg bg-ocean-600 px-4 py-2 text-sm font-semibold text-white hover:bg-ocean-500"
                >
                  Request Technical Assistance
                </Link>
              </Card>
            </div>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
