'use client';

import { VerificationTargetType } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface VerificationItem {
  id: string;
  targetType: string;
  targetId: string;
  status: string;
  evidenceSummary: string;
  evidenceUrl: string | null;
  reviewNotes: string | null;
  createdAt: string;
  submittedBy: { fullName: string; email: string; role: string };
}

export function VerificationQueue({
  title,
  targetTypes,
}: {
  title: string;
  targetTypes: VerificationTargetType[];
}) {
  const queryClient = useQueryClient();
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const query = useQuery<{ data: VerificationItem[] }>({
    queryKey: ['admin', 'verifications', targetTypes.join(',')],
    queryFn: () => apiFetch<{ data: VerificationItem[] }>('/admin/verifications'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, approve, reviewNotes }: { id: string; approve: boolean; reviewNotes: string }) =>
      apiFetch(`/admin/verifications/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ approve, reviewNotes }),
      }),
    onSuccess: (_res, vars) => {
      setFeedback(vars.approve ? 'Verification approved.' : 'Verification rejected.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
  });

  const filtered = (query.data?.data ?? []).filter((v) =>
    targetTypes.includes(v.targetType as VerificationTargetType),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">{title}</h1>

      {feedback ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {feedback}
        </div>
      ) : null}

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Could not load verification queue." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No verification submissions"
          description="Submitted dossiers will appear here for administrator review."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-navy-900">
                      {item.submittedBy.fullName} ({item.submittedBy.email})
                    </span>
                    <StatusBadge status={item.targetType} />
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Target ID: <code>{item.targetId}</code> · Submitted{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700">{item.evidenceSummary}</p>
              {item.reviewNotes ? (
                <p className="rounded bg-slate-50 p-2 text-xs text-slate-700">
                  <strong>Review Notes:</strong> {item.reviewNotes}
                </p>
              ) : null}

              {item.status === 'PENDING' ? (
                <div className="flex flex-wrap gap-2 border-t border-surface-border pt-3">
                  <input
                    value={notesById[item.id] ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Review decision notes (min 5 chars)..."
                    className="min-w-64 flex-1 rounded-lg border border-surface-border px-3 py-1.5 text-sm"
                  />
                  <Button
                    size="sm"
                    onClick={() =>
                      reviewMutation.mutate({
                        id: item.id,
                        approve: true,
                        reviewNotes:
                          (notesById[item.id] ?? '').trim() ||
                          'Verified against submitted evidence dossier.',
                      })
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      reviewMutation.mutate({
                        id: item.id,
                        approve: false,
                        reviewNotes:
                          (notesById[item.id] ?? '').trim() ||
                          'Insufficient verification documentation provided.',
                      })
                    }
                  >
                    Reject
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

