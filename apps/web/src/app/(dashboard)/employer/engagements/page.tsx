'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface EmployerEngRow {
  id: string;
  title: string;
  status: string;
  candidate: { fullName: string };
  _count: { milestones: number; deliverables: number };
}

export default function EmployerEngagementsPage() {
  const query = useQuery<{ data: EmployerEngRow[] }>({
    queryKey: ['engagements', 'mine'],
    queryFn: () => apiFetch<{ data: EmployerEngRow[] }>('/engagements/mine'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Engagement Management</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Failed to load engagements." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No active engagements"
            description="Send an offer from Applications; once accepted, your engagement appears here."
          />
        ) : (
          <div className="space-y-3">
            {query.data?.data.map((eng) => (
              <Card key={eng.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/employer/engagements/${eng.id}`}
                      className="font-semibold text-navy-900 hover:text-ocean-600"
                    >
                      {eng.title}
                    </Link>
                    <StatusBadge status={eng.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    Candidate: {eng.candidate.fullName} · {eng._count.milestones} milestones ·{' '}
                    {eng._count.deliverables} deliverables
                  </p>
                </div>
                <Link
                  href={`/employer/engagements/${eng.id}`}
                  className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Manage
                </Link>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

