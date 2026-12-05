'use client';

import {
  CreateMilestoneSchema,
  CreateReviewSchema,
  EngagementStatus,
  SubmitDeliverableSchema,
  UserRole,
} from '@marinex/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

interface EngagementDetail {
  id: string;
  title: string;
  scope: string;
  agreedAmount: string | null;
  currency: string;
  compensationType: string;
  status: EngagementStatus;
  startedAt: string;
  completedAt: string | null;
  organisation: { id: string; name: string; location: string };
  candidate: { id: string; fullName: string; email: string };
  milestones: Array<{
    id: string;
    title: string;
    description: string;
    dueDate: string | null;
    amount: string | null;
    orderIndex: number;
    status: string;
  }>;
  deliverables: Array<{
    id: string;
    milestoneId: string | null;
    title: string;
    description: string;
    artifactUrl: string | null;
    status: string;
    reviewNotes: string | null;
    createdAt: string;
  }>;
  reviews: Array<{
    id: string;
    reviewerId: string;
    rating: number;
    comment: string;
    reviewer: { fullName: string };
  }>;
  paymentRecords: Array<{
    id: string;
    amount: string;
    currency: string;
    status: string;
    referenceCode: string | null;
  }>;
}

export function EngagementDetailView({ engagementId }: { engagementId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDetails, setDisputeDetails] = useState('');

  const query = useQuery<EngagementDetail>({
    queryKey: ['engagement', engagementId],
    queryFn: () => apiFetch<EngagementDetail>(`/engagements/${engagementId}`),
  });

  const msForm = useForm<z.infer<typeof CreateMilestoneSchema>>({
    resolver: zodResolver(CreateMilestoneSchema),
  });
  const delForm = useForm<z.infer<typeof SubmitDeliverableSchema>>({
    resolver: zodResolver(SubmitDeliverableSchema),
  });
  const revForm = useForm<z.infer<typeof CreateReviewSchema>>({
    resolver: zodResolver(CreateReviewSchema),
    defaultValues: { rating: 5 },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['engagement', engagementId] });
    queryClient.invalidateQueries({ queryKey: ['engagements', 'mine'] });
  };

  const acceptMutation = useMutation({
    mutationFn: () => apiFetch(`/engagements/${engagementId}/accept`, { method: 'PATCH' }),
    onSuccess: () => {
      setFeedback('Engagement accepted and active.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Action failed'),
  });

  const createMilestoneMutation = useMutation({
    mutationFn: (data: z.infer<typeof CreateMilestoneSchema>) =>
      apiFetch(`/engagements/${engagementId}/milestones`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      msForm.reset();
      setErrorMsg(null);
      setFeedback('Milestone created.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Milestone creation failed'),
  });

  const submitDeliverableMutation = useMutation({
    mutationFn: (data: z.infer<typeof SubmitDeliverableSchema>) =>
      apiFetch(`/engagements/${engagementId}/deliverables`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      delForm.reset();
      setErrorMsg(null);
      setFeedback('Deliverable submitted for employer review.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Deliverable submit failed'),
  });

  const revisionMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/engagements/${engagementId}/request-revision`, {
        method: 'POST',
        body: JSON.stringify({ reviewNotes: revisionNotes }),
      }),
    onSuccess: () => {
      setRevisionNotes('');
      setErrorMsg(null);
      setFeedback('Revision requested.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Revision request failed'),
  });

  const completeMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/engagements/${engagementId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ reviewNotes: 'Approved by employer representative.' }),
      }),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback('Engagement marked as completed.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Completion failed'),
  });

  const reviewMutation = useMutation({
    mutationFn: (data: z.infer<typeof CreateReviewSchema>) =>
      apiFetch(`/engagements/${engagementId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      revForm.reset();
      setErrorMsg(null);
      setFeedback('Review recorded.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Review failed'),
  });

  const disputeMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/engagements/${engagementId}/disputes`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason, details: disputeDetails }),
      }),
    onSuccess: () => {
      setDisputeReason('');
      setDisputeDetails('');
      setFeedback('Dispute logged for administrator review.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Dispute failed'),
  });

  if (query.isLoading) return <LoadingState label="Loading engagement workspace..." />;
  if (query.isError || !query.data) return <ErrorState message="Engagement could not be loaded." />;

  const eng = query.data;
  const isEmployer = user?.role === UserRole.EMPLOYER;
  const isCandidate = user?.role === UserRole.CANDIDATE;
  const alreadyReviewed = eng.reviews.some((r) => r.reviewerId === user?.id);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-navy-900">{eng.title}</h1>
              <StatusBadge status={eng.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {eng.organisation.name} · Candidate: <strong>{eng.candidate.fullName}</strong>
            </p>
          </div>
          {eng.agreedAmount ? (
            <div className="text-right">
              <p className="text-xs text-slate-500">Agreed Compensation</p>
              <p className="text-lg font-bold text-navy-900 tabular-nums">
                {eng.currency} {Number(eng.agreedAmount).toLocaleString()}
              </p>
            </div>
          ) : null}
        </div>
        <p className="mt-4 text-sm text-slate-700">{eng.scope}</p>

        {isCandidate && eng.status === EngagementStatus.PENDING_ACCEPTANCE ? (
          <div className="mt-4">
            <Button onClick={() => acceptMutation.mutate()} disabled={acceptMutation.isPending}>
              Accept &amp; Activate Engagement
            </Button>
          </div>
        ) : null}
      </Card>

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

      <Card className="p-6">
        <h2 className="text-base font-semibold text-navy-900">Milestones</h2>
        <div className="mt-3 space-y-2">
          {eng.milestones.length === 0 ? (
            <p className="text-sm text-slate-500">No milestones created yet.</p>
          ) : (
            eng.milestones.map((ms) => (
              <div
                key={ms.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-surface-border p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    {ms.orderIndex}. {ms.title}
                  </p>
                  <p className="text-xs text-slate-600">{ms.description}</p>
                </div>
                <div className="flex items-center gap-3">
                  {ms.amount ? (
                    <span className="text-xs font-semibold text-navy-900 tabular-nums">
                      {eng.currency} {Number(ms.amount).toLocaleString()}
                    </span>
                  ) : null}
                  <StatusBadge status={ms.status} />
                </div>
              </div>
            ))
          )}
        </div>

        {isEmployer &&
        eng.status !== EngagementStatus.COMPLETED &&
        eng.status !== EngagementStatus.CANCELLED ? (
          <form
            onSubmit={msForm.handleSubmit((data) => createMilestoneMutation.mutate(data))}
            className="mt-5 grid gap-3 border-t border-surface-border pt-4 sm:grid-cols-3"
          >
            <input
              {...msForm.register('title')}
              placeholder="Milestone title"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              {...msForm.register('description')}
              placeholder="Milestone deliverables"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="number"
              {...msForm.register('amount')}
              placeholder="Amount (KES, optional)"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <div>
              <Button type="submit" size="sm" disabled={createMilestoneMutation.isPending}>
                Add Milestone
              </Button>
            </div>
          </form>
        ) : null}
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-navy-900">Deliverables &amp; Review</h2>
        <div className="mt-3 space-y-3">
          {eng.deliverables.length === 0 ? (
            <p className="text-sm text-slate-500">No deliverables submitted yet.</p>
          ) : (
            eng.deliverables.map((d) => (
              <div key={d.id} className="rounded-lg border border-surface-border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-navy-900">{d.title}</p>
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-1 text-xs text-slate-600">{d.description}</p>
                {d.reviewNotes ? (
                  <p className="mt-2 rounded bg-slate-50 p-2 text-xs text-slate-700">
                    <strong>Review Note:</strong> {d.reviewNotes}
                  </p>
                ) : null}
              </div>
            ))
          )}
        </div>

        {isCandidate &&
        (eng.status === EngagementStatus.ACTIVE ||
          eng.status === EngagementStatus.REVISION_REQUESTED) ? (
          <form
            onSubmit={delForm.handleSubmit((data) => submitDeliverableMutation.mutate(data))}
            className="mt-5 grid gap-3 border-t border-surface-border pt-4 sm:grid-cols-2"
          >
            <select
              {...delForm.register('milestoneId')}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">General Engagement Deliverable</option>
              {eng.milestones.map((ms) => (
                <option key={ms.id} value={ms.id}>
                  Milestone {ms.orderIndex}: {ms.title}
                </option>
              ))}
            </select>
            <input
              {...delForm.register('title')}
              placeholder="Deliverable title"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <textarea
              {...delForm.register('description')}
              placeholder="Describe deliverable work and verification checklist..."
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              {...delForm.register('artifactUrl')}
              placeholder="Artifact / logbook URL (optional)"
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <div>
              <Button type="submit" disabled={submitDeliverableMutation.isPending}>
                Submit Deliverable
              </Button>
            </div>
          </form>
        ) : null}

        {isEmployer && eng.status === EngagementStatus.SUBMITTED_FOR_REVIEW ? (
          <div className="mt-5 space-y-3 border-t border-surface-border pt-4">
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => completeMutation.mutate()} disabled={completeMutation.isPending}>
                Approve Completion
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                revisionMutation.mutate();
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Revision feedback notes (min 5 chars)..."
                required
                minLength={5}
                className="min-w-64 flex-1 rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
              <Button type="submit" variant="outline" disabled={revisionMutation.isPending}>
                Request Revision
              </Button>
            </form>
          </div>
        ) : null}
      </Card>

      {eng.status === EngagementStatus.COMPLETED ? (
        <Card className="p-6">
          <h2 className="text-base font-semibold text-navy-900">Reviews</h2>
          <div className="mt-3 space-y-2">
            {eng.reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-surface-border p-3 text-sm">
                <p className="font-semibold text-navy-900">
                  {r.reviewer.fullName} — {r.rating}/5
                </p>
                <p className="text-xs text-slate-600">{r.comment}</p>
              </div>
            ))}
          </div>
          {!alreadyReviewed ? (
            <form
              onSubmit={revForm.handleSubmit((data) => reviewMutation.mutate(data))}
              className="mt-4 grid gap-3 border-t border-surface-border pt-4 sm:grid-cols-4"
            >
              <select
                {...revForm.register('rating')}
                className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Good</option>
                <option value={3}>3 - Satisfactory</option>
                <option value={2}>2 - Needs Improvement</option>
                <option value={1}>1 - Poor</option>
              </select>
              <input
                {...revForm.register('comment')}
                placeholder="Write factual engagement feedback..."
                className="sm:col-span-3 rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
              <div>
                <Button type="submit" size="sm" disabled={reviewMutation.isPending}>
                  Submit Review
                </Button>
              </div>
            </form>
          ) : null}
        </Card>
      ) : null}

      {eng.status !== EngagementStatus.DISPUTED &&
      eng.status !== EngagementStatus.CANCELLED ? (
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-navy-900">Escalate / Raise Dispute</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              disputeMutation.mutate();
            }}
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            <input
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Dispute reason"
              required
              minLength={5}
              className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <input
              value={disputeDetails}
              onChange={(e) => setDisputeDetails(e.target.value)}
              placeholder="Factual details for admin review"
              required
              minLength={10}
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <div>
              <Button type="submit" size="sm" variant="danger" disabled={disputeMutation.isPending}>
                Raise Dispute
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}

