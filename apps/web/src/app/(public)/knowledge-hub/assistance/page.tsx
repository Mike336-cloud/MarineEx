'use client';

import { PaginatedResponse } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LifeBuoy, Lock, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { MachineryListItem, TechnicalAssistanceItem } from '@/features/knowledge-hub/types';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';

export default function TechnicalAssistancePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const [machineryId, setMachineryId] = useState('');
  const [machineryName, setMachineryName] = useState('');
  const [manufacturerName, setManufacturerName] = useState('');
  const [modelName, setModelName] = useState('');
  const [technicalCategory, setTechnicalCategory] = useState('Propulsion & Engine Systems');
  const [issueTitle, setIssueTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [preferredContact, setPreferredContact] = useState('Platform Notification & Email');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mid = params.get('machineryId');
    const mname = params.get('machineryName');
    if (mid) setMachineryId(mid);
    if (mname) setMachineryName(mname);
  }, []);

  const machineryOptionsQuery = useQuery<PaginatedResponse<MachineryListItem>>({
    queryKey: ['machinery-options-assistance'],
    queryFn: () => apiFetch('/machinery?limit=50'),
  });

  const myRequestsQuery = useQuery<{ data: TechnicalAssistanceItem[] }>({
    queryKey: ['technical-assistance-mine'],
    queryFn: () => apiFetch('/technical-assistance/mine'),
    enabled: isAuthenticated,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch<TechnicalAssistanceItem>('/technical-assistance', {
        method: 'POST',
        body: JSON.stringify({
          machineryId: machineryId || null,
          machineryName,
          manufacturerName: manufacturerName.trim() || null,
          modelName: modelName.trim() || null,
          technicalCategory,
          issueTitle,
          description,
          attachmentUrl: attachmentUrl.trim() || null,
          preferredContact,
        }),
      }),
    onSuccess: (created) => {
      setSuccessMsg(`Private Technical Assistance request submitted (${created.status}).`);
      setIssueTitle('');
      setDescription('');
      setAttachmentUrl('');
      queryClient.invalidateQueries({ queryKey: ['technical-assistance-mine'] });
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <Link
            href="/knowledge-hub"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ocean-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Machinery Knowledge Hub
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-navy-900">Technical Assistance</h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit a private inquiry for OEM documentation sourcing or escalation to an authorised
            technical liaison. Requests are visible only to you, administrators, and your assigned liaison.
          </p>
        </div>

        {authLoading ? (
          <LoadingState label="Checking session..." />
        ) : !isAuthenticated ? (
          <Card className="p-8 text-center space-y-4">
            <Lock className="mx-auto h-8 w-8 text-ocean-600" />
            <h2 className="text-lg font-bold text-navy-900">Sign In Required for Private Requests</h2>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              Technical Assistance submissions are private records tracked under your account so you
              can receive verified liaison updates.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                href="/login?next=/knowledge-hub/assistance"
                className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg border border-surface-border px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50"
              >
                Register Account
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="p-6 lg:col-span-3 space-y-4">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-ocean-600" />
                Submit Private Technical Assistance Request
              </h2>

              {successMsg ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  {successMsg}
                </div>
              ) : null}

              {submitMutation.isError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {submitMutation.error instanceof Error
                    ? submitMutation.error.message
                    : 'Could not submit technical assistance request.'}
                </div>
              ) : null}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSuccessMsg('');
                  submitMutation.mutate();
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Link Knowledge Hub Profile (Optional)
                    </label>
                    <select
                      value={machineryId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMachineryId(val);
                        const match = machineryOptionsQuery.data?.data.find((m) => m.id === val);
                        if (match && !machineryName) setMachineryName(match.name);
                      }}
                      className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Other / Not listed</option>
                      {(machineryOptionsQuery.data?.data ?? []).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ta-machinery-name" className="mb-1 block text-xs font-medium text-slate-700">
                      Machinery Name *
                    </label>
                    <input
                      id="ta-machinery-name"
                      required
                      value={machineryName}
                      onChange={(e) => setMachineryName(e.target.value)}
                      placeholder="e.g., Main marine diesel engine"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Manufacturer (If verified)
                    </label>
                    <input
                      value={manufacturerName}
                      onChange={(e) => setManufacturerName(e.target.value)}
                      placeholder="Leave blank if unverified"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Model (If verified)
                    </label>
                    <input
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      placeholder="Leave blank if unverified"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Technical Category *
                    </label>
                    <input
                      required
                      value={technicalCategory}
                      onChange={(e) => setTechnicalCategory(e.target.value)}
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ta-issue-title" className="mb-1 block text-xs font-medium text-slate-700">
                    Issue or Inquiry Title *
                  </label>
                  <input
                    id="ta-issue-title"
                    required
                    minLength={5}
                    value={issueTitle}
                    onChange={(e) => setIssueTitle(e.target.value)}
                    placeholder="Concise summary of documentation needed or specialist consultation"
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ta-description" className="mb-1 block text-xs font-medium text-slate-700">
                    Detailed Context * (min 15 characters)
                  </label>
                  <textarea
                    id="ta-description"
                    required
                    minLength={15}
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe vessel/facility context, operational background, and desired technical reference or specialist guidance..."
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Preferred Contact Channel *
                    </label>
                    <input
                      required
                      value={preferredContact}
                      onChange={(e) => setPreferredContact(e.target.value)}
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Supporting Attachment Link (Optional)
                    </label>
                    <input
                      value={attachmentUrl}
                      onChange={(e) => setAttachmentUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <Button type="submit" disabled={submitMutation.isPending}>
                  <Send className="h-4 w-4" />
                  {submitMutation.isPending ? 'Submitting...' : 'Submit Private Request'}
                </Button>
              </form>
            </Card>

            <Card className="p-6 lg:col-span-2 space-y-4">
              <h2 className="text-base font-bold text-navy-900">Your Private Requests</h2>

              {myRequestsQuery.isLoading ? (
                <LoadingState label="Loading your assistance requests..." />
              ) : myRequestsQuery.isError ? (
                <ErrorState message="Could not load your requests." />
              ) : (myRequestsQuery.data?.data.length ?? 0) === 0 ? (
                <EmptyState
                  title="No requests yet"
                  description="Requests you submit appear here with real-time assignment and resolution updates."
                />
              ) : (
                <div className="space-y-3">
                  {myRequestsQuery.data?.data.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-lg border border-surface-border bg-slate-50 p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-navy-900">{req.issueTitle}</span>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="text-slate-600">
                        Machinery: <strong>{req.machineryName}</strong> · Manufacturer:{' '}
                        {req.manufacturerName || 'Not yet verified'}
                      </p>
                      <p className="text-slate-700">{req.description}</p>
                      {req.liaison ? (
                        <p className="text-ocean-700 font-medium">
                          Assigned Liaison: {req.liaison.user?.fullName ?? 'Authorised Specialist'}
                          {req.liaison.organisation ? ` (${req.liaison.organisation.name})` : ''}
                        </p>
                      ) : null}
                      {req.resolutionNotes ? (
                        <p className="rounded border border-emerald-200 bg-white p-2 text-emerald-900">
                          <strong>Resolution Note:</strong> {req.resolutionNotes}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </PublicShell>
  );
}

