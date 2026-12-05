'use client';

import { ApplicationStatus, UserRole } from '@marinex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Button, Card, StatusBadge } from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

export interface EmployerAppRecord {
  id: string;
  status: ApplicationStatus;
  coverNote: string;
  relevantExperience: string;
  availabilityNote: string;
  createdAt: string;
  opportunity?: { id: string; title: string; currency: string };
  proposal: { proposedBudget: string | null; currency: string } | null;
  engagement: { id: string; status: string } | null;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    profile?: {
      headline: string;
      location: string;
      yearsExperience: number;
      verificationStatus: string;
    } | null;
  };
}

export function EmployerApplicationCard({
  app,
  invalidateKeys,
}: {
  app: EmployerAppRecord;
  invalidateKeys: string[][];
}) {
  const queryClient = useQueryClient();
  const [offerAmount, setOfferAmount] = useState(
    app.proposal?.proposedBudget ? String(Number(app.proposal.proposedBudget)) : '',
  );
  const [offerTerms, setOfferTerms] = useState('');
  const [showOfferBox, setShowOfferBox] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: {
      status: ApplicationStatus;
      offerAmount?: number;
      offerTerms?: string;
    }) =>
      apiFetch(`/applications/${app.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setErrMsg(null);
      setShowOfferBox(false);
      for (const k of invalidateKeys) {
        queryClient.invalidateQueries({ queryKey: k });
      }
    },
    onError: (e) => setErrMsg(e instanceof ApiError ? e.message : 'Status update failed'),
  });

  return (
    <Card className="p-5">
      <div data-testid="application-card" className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/employer/candidates/${app.candidate.id}`}
              className="text-base font-semibold text-navy-900 hover:text-ocean-600"
            >
              {app.candidate.fullName}
            </Link>
            <StatusBadge status={app.status} />
          </div>
          {app.opportunity ? (
            <p className="text-xs font-medium text-ocean-600">
              Opportunity: {app.opportunity.title}
            </p>
          ) : null}
          <p className="mt-0.5 text-xs text-slate-600">
            {app.candidate.profile?.headline ?? 'Maritime Candidate'} ·{' '}
            {app.candidate.profile?.location ?? 'Mombasa'} · {app.availabilityNote}
          </p>
          <p className="mt-2 text-sm text-slate-700">{app.coverNote}</p>
          {app.proposal?.proposedBudget ? (
            <p className="mt-1 text-xs font-medium text-navy-900 tabular-nums">
              Proposed Budget: {app.proposal.currency}{' '}
              {Number(app.proposal.proposedBudget).toLocaleString()}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/employer/candidates/${app.candidate.id}`}
            className="rounded-lg border border-surface-border px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
          >
            View Candidate
          </Link>

          {app.status === ApplicationStatus.SUBMITTED ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => mutation.mutate({ status: ApplicationStatus.UNDER_REVIEW })}
            >
              Mark Under Review
            </Button>
          ) : null}

          {(app.status === ApplicationStatus.SUBMITTED ||
            app.status === ApplicationStatus.UNDER_REVIEW) ? (
            <Button
              size="sm"
              onClick={() => mutation.mutate({ status: ApplicationStatus.SHORTLISTED })}
            >
              Shortlist
            </Button>
          ) : null}

          {app.status === ApplicationStatus.SHORTLISTED ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => mutation.mutate({ status: ApplicationStatus.INTERVIEW })}
            >
              Move to Interview
            </Button>
          ) : null}

          {(app.status === ApplicationStatus.SHORTLISTED ||
            app.status === ApplicationStatus.INTERVIEW) ? (
            <Button size="sm" onClick={() => setShowOfferBox((v) => !v)}>
              Send Offer
            </Button>
          ) : null}

          {app.engagement ? (
            <Link
              href={`/employer/engagements/${app.engagement.id}`}
              className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              Manage Engagement
            </Link>
          ) : null}

          {app.status !== ApplicationStatus.ACCEPTED &&
          app.status !== ApplicationStatus.REJECTED &&
          app.status !== ApplicationStatus.WITHDRAWN ? (
            <Button
              size="sm"
              variant="danger"
              onClick={() => mutation.mutate({ status: ApplicationStatus.REJECTED })}
            >
              Reject
            </Button>
          ) : null}
        </div>
      </div>

      {errMsg ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">
          {errMsg}
        </div>
      ) : null}

      {showOfferBox ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({
              status: ApplicationStatus.OFFERED,
              offerAmount: offerAmount ? Number(offerAmount) : undefined,
              offerTerms: offerTerms || undefined,
            });
          }}
          className="mt-4 grid gap-3 rounded-lg border border-surface-border bg-slate-50 p-3 sm:grid-cols-3"
        >
          <input
            type="number"
            value={offerAmount}
            onChange={(e) => setOfferAmount(e.target.value)}
            placeholder="Agreed Amount (KES)"
            className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-sm"
          />
          <input
            value={offerTerms}
            onChange={(e) => setOfferTerms(e.target.value)}
            placeholder="Offer scope / supervision terms..."
            className="sm:col-span-2 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-sm"
          />
          <div>
            <Button type="submit" size="sm" disabled={mutation.isPending}>
              Confirm Offer
            </Button>
          </div>
        </form>
      ) : null}
    </Card>
  );
}

export const EMPLOYER_ROLE_GUARD = [UserRole.EMPLOYER];

