'use client';

import { UserRole, WITHDRAWABLE_APPLICATION_STATUSES, ApplicationStatus } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

interface CandidateAppItem {
  id: string;
  status: ApplicationStatus;
  coverNote: string;
  offerTerms: string | null;
  offerAmount: string | null;
  offerCurrency: string | null;
  createdAt: string;
  engagement: { id: string; status: string } | null;
  proposal: { proposedBudget: string | null; currency: string } | null;
  opportunity: {
    id: string;
    title: string;
    location: string;
    organisation: { id: string; name: string };
  };
}

export default function CandidateApplicationsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const query = useQuery<{ data: CandidateAppItem[] }>({
    queryKey: ['candidate', 'applications'],
    queryFn: () => apiFetch<{ data: CandidateAppItem[] }>('/applications/mine'),
  });

  const withdrawMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/applications/${id}/withdraw`, { method: 'PATCH' }),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback('Application withdrawn.');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'applications'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Unable to withdraw'),
  });

  const respondOfferMutation = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      apiFetch(`/applications/${id}/respond-offer`, {
        method: 'POST',
        body: JSON.stringify({ accept }),
      }),
    onSuccess: (_res, vars) => {
      setErrorMsg(null);
      setFeedback(vars.accept ? 'Offer accepted! Engagement is now active.' : 'Offer declined.');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'applications'] });
      queryClient.invalidateQueries({ queryKey: ['candidate', 'engagements'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Action failed'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-navy-900">My Applications</h1>
          <Link
            href="/opportunities"
            className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
          >
            Browse Opportunities
          </Link>
        </div>

        {feedback ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {feedback}
          </div>
        ) : null}
        {errorMsg ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : null}

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Failed to load applications." onRetry={() => query.refetch()} />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No applications yet"
            description="Apply to maritime opportunities to track your proposals and offers here."
          />
        ) : (
          <div className="space-y-4">
            {query.data?.data.map((app) => (
              <Card key={app.id} className="p-5">
                <div data-testid="candidate-application-card" className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/opportunities/${app.opportunity.id}`}
                        className="text-base font-semibold text-navy-900 hover:text-ocean-600"
                      >
                        {app.opportunity.title}
                      </Link>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {app.opportunity.organisation.name} · {app.opportunity.location} · Applied{' '}
                      {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-2 text-sm text-slate-700">{app.coverNote}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {app.status === ApplicationStatus.OFFERED ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            respondOfferMutation.mutate({ id: app.id, accept: true })
                          }
                          disabled={respondOfferMutation.isPending}
                        >
                          Accept Offer
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            respondOfferMutation.mutate({ id: app.id, accept: false })
                          }
                          disabled={respondOfferMutation.isPending}
                        >
                          Decline
                        </Button>
                      </>
                    ) : null}

                    {app.engagement ? (
                      <Link
                        href={`/candidate/engagements/${app.engagement.id}`}
                        className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Open Engagement
                      </Link>
                    ) : null}

                    {WITHDRAWABLE_APPLICATION_STATUSES.includes(app.status) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => withdrawMutation.mutate(app.id)}
                        disabled={withdrawMutation.isPending}
                      >
                        Withdraw
                      </Button>
                    ) : null}
                  </div>
                </div>

                {app.status === ApplicationStatus.OFFERED ? (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    <strong>Offer Details:</strong>{' '}
                    {app.offerAmount
                      ? `${app.offerCurrency ?? 'KES'} ${Number(app.offerAmount).toLocaleString()} · `
                      : ''}
                    {app.offerTerms ?? 'Standard supervised engagement terms'}
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

