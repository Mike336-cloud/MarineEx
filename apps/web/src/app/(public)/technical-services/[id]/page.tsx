'use client';

import { ServiceRequestStatus, UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

interface ServiceRequestDetail {
  id: string;
  organisationId: string;
  title: string;
  description: string;
  restrictedDetails: string | null;
  equipmentType: string;
  urgency: string;
  location: string;
  requiredExpertise: string;
  sensitivityLevel: string;
  status: ServiceRequestStatus;
  category: { name: string };
  organisation: { id: string; name: string };
  assignments: Array<{
    id: string;
    providerOrgId: string;
    proposalSummary: string;
    estimatedTimeline: string;
    status: string;
    providerOrg: { id: string; name: string };
    responder: { fullName: string };
  }>;
  updates: Array<{
    id: string;
    summary: string;
    createdAt: string;
    author: { fullName: string };
  }>;
  resolution: {
    id: string;
    outcomeSummary: string;
    safetySignoffConfirmed: boolean;
    resolvedAt: string;
    approvedBy: { fullName: string };
  } | null;
}

export default function TechnicalServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [proposalSummary, setProposalSummary] = useState('');
  const [estimatedTimeline, setEstimatedTimeline] = useState('');
  const [updateSummary, setUpdateSummary] = useState('');
  const [readyForSignOff, setReadyForSignOff] = useState(false);
  const [outcomeSummary, setOutcomeSummary] = useState('');
  const [safetySignoff, setSafetySignoff] = useState(false);
  const [createKnowledge, setCreateKnowledge] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const query = useQuery<ServiceRequestDetail>({
    queryKey: ['technical-service', params.id],
    queryFn: () => apiFetch<ServiceRequestDetail>(`/technical-services/requests/${params.id}`),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['technical-service', params.id] });
  };

  const respondMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/technical-services/requests/${params.id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ proposalSummary, estimatedTimeline }),
      }),
    onSuccess: () => {
      setProposalSummary('');
      setEstimatedTimeline('');
      setErrorMsg(null);
      setFeedback('Provider response submitted.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Response failed'),
  });

  const assignMutation = useMutation({
    mutationFn: (assignmentId: string) =>
      apiFetch(`/technical-services/requests/${params.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignmentId }),
      }),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback('Technical service provider assigned.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Assignment failed'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/technical-services/requests/${params.id}/updates`, {
        method: 'POST',
        body: JSON.stringify({ summary: updateSummary, readyForSignOff }),
      }),
    onSuccess: () => {
      setUpdateSummary('');
      setErrorMsg(null);
      setFeedback('Service update logged.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Update failed'),
  });

  const resolveMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/technical-services/requests/${params.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          outcomeSummary,
          safetySignoffConfirmed: safetySignoff,
          createKnowledgeRecord: createKnowledge,
        }),
      }),
    onSuccess: () => {
      setOutcomeSummary('');
      setErrorMsg(null);
      setFeedback('Outcome confirmed and resolution record completed.');
      invalidate();
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Resolution failed'),
  });

  const req = query.data;
  const userOrgIds = user?.organisations.map((o) => o.id) ?? [];
  const isOwnerOrg = Boolean(req && userOrgIds.includes(req.organisationId));
  const isAssignedProvider = Boolean(
    req &&
      req.assignments.some(
        (a) => a.status === 'SELECTED' && userOrgIds.includes(a.providerOrgId),
      ),
  );

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <Link
          href="/technical-services"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ocean-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Technical Services
        </Link>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError || !req ? (
          <ErrorState message="Technical service request could not be loaded." />
        ) : (
          <>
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

            <Card className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={req.urgency} />
                  <StatusBadge status={req.status} />
                  <StatusBadge status={req.sensitivityLevel} />
                </div>
                <span className="text-xs text-slate-500">{req.category.name}</span>
              </div>
              <h1 className="text-2xl font-bold text-navy-900">{req.title}</h1>
              <p className="text-xs text-slate-600">
                Requested by <strong>{req.organisation.name}</strong> · {req.location} · Equipment:{' '}
                <strong>{req.equipmentType}</strong>
              </p>
              <p className="text-sm text-slate-700">{req.description}</p>
              <p className="text-xs text-slate-600">
                <strong>Required Expertise:</strong> {req.requiredExpertise}
              </p>

              {req.restrictedDetails ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <strong className="inline-flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5" /> Restricted Authorised Details:
                  </strong>{' '}
                  {req.restrictedDetails}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  Restricted operational details are redacted unless you belong to the requesting
                  organisation or assigned service provider.
                </p>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-base font-semibold text-navy-900">
                Provider Responses &amp; Assignment
              </h2>
              {req.assignments.length === 0 ? (
                <p className="text-sm text-slate-500">No service provider responses yet.</p>
              ) : (
                <div className="space-y-3">
                  {req.assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-surface-border p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-navy-900">
                            {a.providerOrg.name}
                          </p>
                          <StatusBadge status={a.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{a.proposalSummary}</p>
                        <p className="text-xs text-slate-500">
                          Timeline: {a.estimatedTimeline} · Contact: {a.responder.fullName}
                        </p>
                      </div>
                      {isOwnerOrg &&
                      (req.status === ServiceRequestStatus.OPEN ||
                        req.status === ServiceRequestStatus.MATCHING) ? (
                        <Button
                          size="sm"
                          onClick={() => assignMutation.mutate(a.id)}
                          disabled={assignMutation.isPending}
                        >
                          Assign Provider
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              {user?.role === UserRole.SERVICE_PROVIDER &&
              (req.status === ServiceRequestStatus.OPEN ||
                req.status === ServiceRequestStatus.MATCHING) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    respondMutation.mutate();
                  }}
                  className="space-y-3 border-t border-surface-border pt-4"
                >
                  <h3 className="text-sm font-semibold text-navy-900">Submit Provider Response</h3>
                  <textarea
                    value={proposalSummary}
                    onChange={(e) => setProposalSummary(e.target.value)}
                    placeholder="Describe authorised capability and inspection approach (min 10 chars)..."
                    required
                    minLength={10}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                  <input
                    value={estimatedTimeline}
                    onChange={(e) => setEstimatedTimeline(e.target.value)}
                    placeholder="Estimated timeline (e.g. 2 business days)"
                    required
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                  <Button type="submit" size="sm" disabled={respondMutation.isPending}>
                    Submit Response
                  </Button>
                </form>
              ) : null}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-base font-semibold text-navy-900">Coordination Updates</h2>
              {req.updates.length === 0 ? (
                <p className="text-sm text-slate-500">No updates logged yet.</p>
              ) : (
                <ul className="space-y-2">
                  {req.updates.map((u) => (
                    <li key={u.id} className="rounded-lg border border-surface-border p-3 text-sm">
                      <p className="text-slate-800">{u.summary}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {u.author.fullName} · {new Date(u.createdAt).toLocaleString()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {(isAssignedProvider || isOwnerOrg) &&
              (req.status === ServiceRequestStatus.ASSIGNED ||
                req.status === ServiceRequestStatus.IN_PROGRESS ||
                req.status === ServiceRequestStatus.PENDING_SIGN_OFF) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateMutation.mutate();
                  }}
                  className="space-y-3 border-t border-surface-border pt-4"
                >
                  <textarea
                    value={updateSummary}
                    onChange={(e) => setUpdateSummary(e.target.value)}
                    placeholder="Record factual coordination update (min 10 chars)..."
                    required
                    minLength={10}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      id="readySignOff"
                      type="checkbox"
                      checked={readyForSignOff}
                      onChange={(e) => setReadyForSignOff(e.target.checked)}
                    />
                    <label htmlFor="readySignOff" className="text-xs text-slate-700">
                      Mark ready for authorised organisation sign-off
                    </label>
                  </div>
                  <Button type="submit" size="sm" disabled={updateMutation.isPending}>
                    Log Service Update
                  </Button>
                </form>
              ) : null}
            </Card>

            {req.resolution ? (
              <Card className="border-emerald-200 bg-emerald-50 p-6">
                <h2 className="text-base font-semibold text-emerald-950">
                  Authorised Resolution Record
                </h2>
                <p className="mt-2 text-sm text-emerald-900">{req.resolution.outcomeSummary}</p>
                <p className="mt-2 text-xs text-emerald-800">
                  Confirmed by {req.resolution.approvedBy.fullName} · Safety Sign-off:{' '}
                  {req.resolution.safetySignoffConfirmed ? 'Confirmed' : 'Pending'}
                </p>
              </Card>
            ) : isOwnerOrg &&
              (req.status === ServiceRequestStatus.ASSIGNED ||
                req.status === ServiceRequestStatus.IN_PROGRESS ||
                req.status === ServiceRequestStatus.PENDING_SIGN_OFF) ? (
              <Card className="p-6">
                <h2 className="text-base font-semibold text-navy-900">
                  Authorised Personnel Outcome Approval &amp; Resolution
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    resolveMutation.mutate();
                  }}
                  className="mt-3 space-y-3"
                >
                  <textarea
                    value={outcomeSummary}
                    onChange={(e) => setOutcomeSummary(e.target.value)}
                    placeholder="Document verified resolution outcome (min 15 chars)..."
                    required
                    minLength={15}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      id="safetySignoff"
                      type="checkbox"
                      checked={safetySignoff}
                      onChange={(e) => setSafetySignoff(e.target.checked)}
                      required
                    />
                    <label htmlFor="safetySignoff" className="text-xs font-medium text-navy-900">
                      I confirm that an authorised representative reviewed and approved this outcome
                      outside automated platform processes.
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="createKnowledge"
                      type="checkbox"
                      checked={createKnowledge}
                      onChange={(e) => setCreateKnowledge(e.target.checked)}
                    />
                    <label htmlFor="createKnowledge" className="text-xs text-slate-700">
                      Submit continuity summary for Knowledge Record review
                    </label>
                  </div>
                  <Button type="submit" disabled={resolveMutation.isPending}>
                    Confirm Outcome &amp; Complete Resolution
                  </Button>
                </form>
              </Card>
            ) : null}
          </>
        )}
      </div>
    </PublicShell>
  );
}

