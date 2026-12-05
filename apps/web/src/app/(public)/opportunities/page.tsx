'use client';

import { OpportunityType, PaginatedResponse, WorkMode } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface SkillRef {
  id: string;
  name: string;
  slug: string;
}

interface OpportunityItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  opportunityType: string;
  location: string;
  workMode: string;
  duration: string;
  compensationType: string;
  compensationMin: string | null;
  compensationMax: string | null;
  currency: string;
  applicationDeadline: string;
  organisation: {
    id: string;
    name: string;
    location: string;
    verificationStatus: string;
    isDemo: boolean;
  };
  skills: Array<{ skill: SkillRef }>;
}

export default function BrowseOpportunitiesPage() {
  const [search, setSearch] = useState('');
  const [opportunityType, setOpportunityType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState<'newest' | 'deadline'>('newest');
  const [page, setPage] = useState(1);

  const skillsQuery = useQuery<{ data: SkillRef[] }>({
    queryKey: ['skills'],
    queryFn: () => apiFetch<{ data: SkillRef[] }>('/skills'),
  });

  const oppsQuery = useQuery<PaginatedResponse<OpportunityItem>>({
    queryKey: ['opportunities', search, opportunityType, workMode, skill, sort, page],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (opportunityType) qs.set('opportunityType', opportunityType);
      if (workMode) qs.set('workMode', workMode);
      if (skill) qs.set('skill', skill);
      qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('limit', '9');
      return apiFetch<PaginatedResponse<OpportunityItem>>(`/opportunities?${qs.toString()}`);
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Maritime Opportunities</h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore full-time roles, freelance assignments, supervised cadetships, graduate
            placements, and technical coordination contracts.
          </p>
        </div>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <label htmlFor="opp-search" className="sr-only">
                Search opportunities
              </label>
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="opp-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, organisation, keyword..."
                className="w-full rounded-lg border border-surface-border py-2 pl-9 pr-3 text-sm focus:border-ocean-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Opportunity Type"
              value={opportunityType}
              onChange={(e) => {
                setOpportunityType(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              {Object.values(OpportunityType).map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              aria-label="Work Mode"
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">Any Work Mode</option>
              {Object.values(WorkMode).map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'deadline')}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="deadline">Closing Soonest</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by skill"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs"
            >
              <option value="">All Skills</option>
              {(skillsQuery.data?.data ?? []).map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            {(search || opportunityType || workMode || skill) ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setOpportunityType('');
                  setWorkMode('');
                  setSkill('');
                  setPage(1);
                }}
              >
                Reset filters
              </Button>
            ) : null}
          </div>
        </Card>

        <div className="mt-6">
          {oppsQuery.isLoading ? (
            <LoadingState label="Loading maritime opportunities..." />
          ) : oppsQuery.isError ? (
            <ErrorState
              message="Could not load opportunities."
              onRetry={() => oppsQuery.refetch()}
            />
          ) : (oppsQuery.data?.data.length ?? 0) === 0 ? (
            <EmptyState
              title="No matching opportunities"
              description="Try broadening your search filters or check back for new postings."
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {oppsQuery.data?.data.map((opp) => (
                  <Card key={opp.id} className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded bg-ocean-50 px-2 py-0.5 text-xs font-medium text-ocean-600">
                          {opp.opportunityType.replace(/_/g, ' ')}
                        </span>
                        <StatusBadge status={opp.workMode} />
                      </div>
                      <h2 className="mt-2.5 text-base font-semibold text-navy-900">
                        <Link href={`/opportunities/${opp.id}`} className="hover:text-ocean-600">
                          {opp.title}
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-slate-600">
                        {opp.organisation.name}
                      </p>
                      <p className="mt-2 line-clamp-3 text-sm text-slate-600">{opp.description}</p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {opp.skills.slice(0, 3).map((os) => (
                          <span
                            key={os.skill.id}
                            className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                          >
                            {os.skill.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-surface-border pt-3 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {opp.location}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="h-3.5 w-3.5" />
                          Due {new Date(opp.applicationDeadline).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-semibold text-navy-900 tabular-nums">
                          {opp.compensationMin
                            ? `${opp.currency} ${Number(opp.compensationMin).toLocaleString()}${opp.compensationMax ? ` - ${Number(opp.compensationMax).toLocaleString()}` : ''}`
                            : opp.compensationType.replace(/_/g, ' ')}
                        </span>
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="font-medium text-ocean-600 hover:underline"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {oppsQuery.data && oppsQuery.data.meta.totalPages > 1 ? (
                <div className="mt-6 flex items-center justify-between">
                  <p className="text-xs text-slate-600">
                    Page {oppsQuery.data.meta.page} of {oppsQuery.data.meta.totalPages} (
                    {oppsQuery.data.meta.total} opportunities)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= oppsQuery.data.meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </PublicShell>
  );
}

