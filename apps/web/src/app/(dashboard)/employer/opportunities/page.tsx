'use client';

import { OpportunityStatus, UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface EmployerOpp {
  id: string;
  title: string;
  opportunityType: string;
  location: string;
  status: OpportunityStatus;
  applicationDeadline: string;
  _count: { applications: number };
}

export default function EmployerOpportunitiesPage() {
  const queryClient = useQueryClient();
  const query = useQuery<{ data: EmployerOpp[] }>({
    queryKey: ['employer', 'opportunities'],
    queryFn: () => apiFetch<{ data: EmployerOpp[] }>('/opportunities/mine'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OpportunityStatus }) =>
      apiFetch(`/opportunities/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employer', 'opportunities'] }),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-bold text-navy-900">Manage Opportunities</h1>
          <Link
            href="/employer/opportunities/new"
            className="inline-flex items-center justify-center rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
          >
            Create Opportunity
          </Link>
        </div>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Could not load your opportunities." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No opportunities posted yet"
            description="Create your first maritime opportunity to start receiving candidate proposals."
          />
        ) : (
          <div className="space-y-3">
            {query.data?.data.map((opp) => (
              <Card key={opp.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/opportunities/${opp.id}`}
                        className="text-base font-semibold text-navy-900 hover:text-ocean-600"
                      >
                        {opp.title}
                      </Link>
                      <StatusBadge status={opp.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {opp.opportunityType.replace(/_/g, ' ')} · {opp.location} ·{' '}
                      <strong>{opp._count.applications}</strong> applications
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/employer/opportunities/${opp.id}/applications`}
                      className="rounded-lg border border-surface-border px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
                    >
                      Applications ({opp._count.applications})
                    </Link>
                    <Link
                      href={`/employer/opportunities/${opp.id}/edit`}
                      className="rounded-lg border border-surface-border px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
                    >
                      Edit
                    </Link>
                    {opp.status === OpportunityStatus.DRAFT ||
                    opp.status === OpportunityStatus.PAUSED ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          statusMutation.mutate({ id: opp.id, status: OpportunityStatus.PUBLISHED })
                        }
                      >
                        Publish
                      </Button>
                    ) : null}
                    {opp.status === OpportunityStatus.PUBLISHED ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            statusMutation.mutate({ id: opp.id, status: OpportunityStatus.PAUSED })
                          }
                        >
                          Pause
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            statusMutation.mutate({ id: opp.id, status: OpportunityStatus.CLOSED })
                          }
                        >
                          Close
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

