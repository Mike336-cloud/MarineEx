'use client';

import { PaginatedResponse } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Bot,
  Cog,
  Compass,
  FileText,
  GraduationCap,
  LifeBuoy,
  PlusCircle,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import {
  KnowledgeLevel,
  MachineryCategorySummary,
  MachineryListItem,
  MachineryManufacturerSummary,
  MachineryResourceItem,
} from '@/features/knowledge-hub/types';
import { apiFetch } from '@/lib/api-client';

interface SuggestionItem {
  label: string;
  subtitle: string;
  href: string;
}

export default function KnowledgeHubLandingPage() {
  const [search, setSearch] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [manufacturerId, setManufacturerId] = useState('');
  const [industry, setIndustry] = useState('');
  const [learningLevel, setLearningLevel] = useState<KnowledgeLevel | ''>('');
  const [sort, setSort] = useState<'relevance' | 'recent'>('relevance');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('categoryCode');
    if (cat) setCategoryCode(cat);
  }, []);

  const categoriesQuery = useQuery<{ data: MachineryCategorySummary[] }>({
    queryKey: ['machinery-categories'],
    queryFn: () => apiFetch('/machinery/categories'),
  });

  const manufacturersQuery = useQuery<{ data: MachineryManufacturerSummary[] }>({
    queryKey: ['machinery-manufacturers'],
    queryFn: () => apiFetch('/machinery/manufacturers'),
  });

  const suggestionsQuery = useQuery<{ data: SuggestionItem[] }>({
    queryKey: ['machinery-suggestions', search],
    queryFn: () => apiFetch(`/machinery/suggestions?q=${encodeURIComponent(search)}`),
    enabled: search.trim().length >= 2,
  });

  const machineryQuery = useQuery<PaginatedResponse<MachineryListItem>>({
    queryKey: [
      'machinery-list',
      search,
      categoryCode,
      manufacturerId,
      industry,
      learningLevel,
      sort,
      page,
    ],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (categoryCode) qs.set('categoryCode', categoryCode);
      if (manufacturerId) qs.set('manufacturerId', manufacturerId);
      if (industry) qs.set('industry', industry);
      if (learningLevel) qs.set('learningLevel', learningLevel);
      qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('limit', '12');
      return apiFetch<PaginatedResponse<MachineryListItem>>(`/machinery?${qs.toString()}`);
    },
  });

  const recentResourcesQuery = useQuery<{ data: MachineryResourceItem[] }>({
    queryKey: ['machinery-resources-featured'],
    queryFn: () => apiFetch('/machinery/resources'),
  });

  const resetFilters = () => {
    setSearch('');
    setCategoryCode('');
    setManufacturerId('');
    setIndustry('');
    setLearningLevel('');
    setSort('relevance');
    setPage(1);
  };

  return (
    <PublicShell>
      <section className="border-b border-navy-800 bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-200">
                <Compass className="h-3.5 w-3.5" />
                Maritime &amp; Industrial Machinery Knowledge Database
              </span>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Machinery Knowledge Hub
              </h1>
              <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                Structured, progressive technical knowledge covering propulsion, auxiliary systems,
                deck and cargo machinery, environmental compliance equipment, and port/shipyard systems.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/knowledge-hub/assistant"
                className="inline-flex items-center gap-2 rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
              >
                <Bot className="h-4 w-4" />
                Marine AI Assistant
              </Link>
              <Link
                href="/knowledge-hub/resources"
                className="inline-flex items-center gap-2 rounded-lg border border-sky-300/30 bg-navy-800 px-4 py-2 text-sm font-medium text-white hover:bg-navy-700"
              >
                <FileText className="h-4 w-4" />
                Resources Library
              </Link>
              <Link
                href="/knowledge-hub/assistance"
                className="inline-flex items-center gap-2 rounded-lg border border-sky-300/30 bg-navy-800 px-4 py-2 text-sm font-medium text-white hover:bg-navy-700"
              >
                <LifeBuoy className="h-4 w-4" />
                Technical Assistance
              </Link>
              <Link
                href="/knowledge-hub/contribute"
                className="inline-flex items-center gap-2 rounded-lg border border-sky-300/30 bg-navy-800 px-4 py-2 text-sm font-medium text-white hover:bg-navy-700"
              >
                <PlusCircle className="h-4 w-4" />
                Contribute Knowledge
              </Link>
            </div>
          </div>

          <div className="relative mt-6 max-w-3xl">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search machinery, subsystems, components, turbochargers, winches, BWTS..."
                aria-label="Search machinery knowledge database"
                className="w-full rounded-xl border border-navy-700 bg-white py-2.5 pl-11 pr-4 text-sm text-navy-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {search.trim().length >= 2 && (suggestionsQuery.data?.data.length ?? 0) > 0 ? (
              <div className="mt-1 rounded-xl border border-surface-border bg-white p-2 text-navy-900 shadow-lg">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Quick Suggestions
                </p>
                {suggestionsQuery.data?.data.map((s, idx) => (
                  <Link
                    key={`${s.href}-${idx}`}
                    href={s.href}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    <span className="font-medium text-navy-900">{s.label}</span>
                    <span className="text-xs text-slate-500">{s.subtitle}</span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <p className="mt-4 rounded-lg border border-amber-300/40 bg-amber-950/50 px-3.5 py-2 text-xs text-amber-100">
            <strong>Educational Scope Notice:</strong> Explanations distinguish general engineering
            education from official manufacturer operating manuals. Never substitute platform guides
            for certified STCW training, class rules, or OEM vessel manuals.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Browse by Machinery Category (A–E)</h2>
            {categoryCode ? (
              <button
                type="button"
                onClick={() => {
                  setCategoryCode('');
                  setPage(1);
                }}
                className="text-xs font-medium text-ocean-700 hover:underline"
              >
                Show all categories
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(categoriesQuery.data?.data ?? []).map((cat) => {
              const selected = categoryCode === cat.code;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategoryCode(selected ? '' : cat.code);
                    setPage(1);
                  }}
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? 'border-ocean-600 bg-ocean-50 ring-2 ring-ocean-200'
                      : 'border-surface-border bg-white hover:border-ocean-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">
                      {cat.code}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {cat._count?.machinery ?? 0} verified
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-navy-900">{cat.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={categoryCode}
              onChange={(e) => {
                setCategoryCode(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              {(categoriesQuery.data?.data ?? []).map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code}: {c.name}
                </option>
              ))}
            </select>

            <select
              value={manufacturerId}
              onChange={(e) => {
                setManufacturerId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by manufacturer"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Manufacturers</option>
              {(manufacturersQuery.data?.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={industry}
              onChange={(e) => {
                setIndustry(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by industry scope"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Industry Applications</option>
              <option value="Shipping">Commercial Shipping</option>
              <option value="Ports">Ports &amp; Terminals</option>
              <option value="Shipyard">Shipyards &amp; Dockyards</option>
              <option value="Marine">Marine Workshops</option>
              <option value="Industrial">Coastal Industrial</option>
            </select>

            <select
              value={learningLevel}
              onChange={(e) => {
                setLearningLevel(e.target.value as KnowledgeLevel | '');
                setPage(1);
              }}
              aria-label="Filter by learning level"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Learning Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <div className="flex gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'relevance' | 'recent')}
                aria-label="Sort order"
                className="flex-1 rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                <option value="relevance">Category &amp; Name</option>
                <option value="recent">Recently Published</option>
              </select>
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          </div>
        </Card>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-navy-900">
              Verified Machinery Profiles ({machineryQuery.data?.meta.total ?? 0})
            </h2>
            <p className="text-xs text-slate-600">
              Only admin-reviewed &amp; published profiles appear in public search results.
            </p>
          </div>

          {machineryQuery.isLoading ? (
            <LoadingState label="Loading verified machinery profiles..." />
          ) : machineryQuery.isError ? (
            <ErrorState
              message="Could not load machinery profiles."
              onRetry={() => machineryQuery.refetch()}
            />
          ) : (machineryQuery.data?.data.length ?? 0) === 0 ? (
            <EmptyState
              title="No matching published machinery profiles"
              description="Adjust your search terms or filters, or submit a Technical Assistance inquiry."
              action={
                <Button variant="outline" onClick={resetFilters}>
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {machineryQuery.data?.data.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Cat {item.category.code}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="mt-3 text-base font-bold text-navy-900">
                      <Link href={`/knowledge-hub/${item.slug}`} className="hover:text-ocean-600">
                        {item.name}
                      </Link>
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-ocean-700">
                      {item.subcategory} · {item.classification}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600">{item.summary}</p>
                    <p className="mt-2 text-xs text-slate-500 line-clamp-1">
                      Environment: {item.typicalEnvironment}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-surface-border pt-3 text-xs text-slate-600 space-y-2">
                    <div className="flex items-center justify-between">
                      <span>
                        Manufacturer:{' '}
                        <strong className="text-navy-900">
                          {item.manufacturer?.name ?? 'Not yet verified'}
                        </strong>
                      </span>
                      <span>{item._count?.components ?? 0} components</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <BookOpen className="h-3.5 w-3.5" />
                        {item._count?.sections ?? 0} sections · {item._count?.resources ?? 0} refs
                      </span>
                      <Link
                        href={`/knowledge-hub/${item.slug}`}
                        className="font-semibold text-ocean-700 hover:underline"
                      >
                        Inspect Guide →
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {(machineryQuery.data?.meta.totalPages ?? 1) > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-slate-600">
                Page {page} of {machineryQuery.data?.meta.totalPages ?? 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= (machineryQuery.data?.meta.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-ocean-600" />
                Verified Public Technical References
              </h2>
              <Link
                href="/knowledge-hub/resources"
                className="text-xs font-semibold text-ocean-700 hover:underline"
              >
                Open Library →
              </Link>
            </div>

            {(recentResourcesQuery.data?.data.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-600">No verified references indexed yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {recentResourcesQuery.data?.data.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-surface-border bg-slate-50 p-3.5 text-xs space-y-1.5"
                  >
                    <p className="font-semibold text-navy-900">{r.title}</p>
                    <p className="text-slate-600">
                      {r.publisher} · {r.resourceType.replace(/_/g, ' ')}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500">{r.machinery?.name ?? 'General Reference'}</span>
                      <a
                        href={r.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-ocean-700 hover:underline"
                      >
                        Source
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900">Connect Knowledge to Action</h2>
            <div className="space-y-3 text-sm">
              <Link
                href="/training"
                className="flex items-start gap-3 rounded-lg border border-surface-border p-3 hover:bg-slate-50"
              >
                <GraduationCap className="mt-0.5 h-5 w-5 text-ocean-600 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-900">Technical Training Discovery</p>
                  <p className="text-xs text-slate-600">
                    Explore Mombasa workshops &amp; maritime machinery training programmes.
                  </p>
                </div>
              </Link>
              <Link
                href="/technical-services"
                className="flex items-start gap-3 rounded-lg border border-surface-border p-3 hover:bg-slate-50"
              >
                <Wrench className="mt-0.5 h-5 w-5 text-ocean-600 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-900">Authorised Technical Services</p>
                  <p className="text-xs text-slate-600">
                    Find verified marine engineering &amp; workshop service organisations.
                  </p>
                </div>
              </Link>
              <Link
                href="/knowledge-hub/assistance"
                className="flex items-start gap-3 rounded-lg border border-surface-border p-3 hover:bg-slate-50"
              >
                <Cog className="mt-0.5 h-5 w-5 text-ocean-600 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-900">Request Technical Liaison</p>
                  <p className="text-xs text-slate-600">
                    Escalate complex inquiries privately to an authorised specialist.
                  </p>
                </div>
              </Link>
            </div>
          </Card>
        </section>
      </div>
    </PublicShell>
  );
}
