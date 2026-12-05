'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface EngagementRow {
  id: string;
  title: string;
  status: string;
  agreedAmount: string | null;
  currency: string;
  organisation: { name: string };
  _count: { milestones: number; deliverables: number };
}

export default function CandidateEngagementsPage() {
  const query = useQuery<{ data: EngagementRow[] }>({
    queryKey: ['engagements', 'mine'],
    queryFn: () => apiFetch<{ data: EngagementRow[] }>('/engagements/mine'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">My Engagements</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Could not load engagements." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No engagements yet"
            description="Accepted offers become active engagements tracked with milestones and deliverables."
          />
        ) : (
          <div className="space-y-3">
            {query.data?.data.map((eng) => (
              <Card key={eng.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/candidate/engagements/${eng.id}`}
                      className="font-semibold text-navy-900 hover:text-ocean-600"
                    >
                      {eng.title}
                    </Link>
                    <StatusBadge status={eng.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {eng.organisation.name} · {eng._count.milestones} milestones ·{' '}
                    {eng._count.deliverables} deliverables
                  </p>
                </div>
                <Link
                  href={`/candidate/engagements/${eng.id}`}
                  className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Open Workspace
                </Link>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

