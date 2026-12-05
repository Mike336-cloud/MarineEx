'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

interface TrainingDetail {
  id: string;
  title: string;
  description: string;
  requirements: string;
  location: string;
  deliveryMode: string;
  startDate: string;
  endDate: string;
  capacity: number;
  feeAmount: string;
  currency: string;
  provider: {
    organisation: { name: string; location: string; description: string };
  };
  myApplication: { id: string; status: string } | null;
}

export default function TrainingDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [motivation, setMotivation] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const query = useQuery<TrainingDetail>({
    queryKey: ['training', params.id],
    queryFn: () => apiFetch<TrainingDetail>(`/training/${params.id}`),
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/training/${params.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ motivation }),
      }),
    onSuccess: () => {
      setMotivation('');
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ['training', params.id] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Enrollment failed'),
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <Link
          href="/training"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ocean-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Training Opportunities
        </Link>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError || !query.data ? (
          <ErrorState message="Training course could not be loaded." />
        ) : (
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={query.data.deliveryMode} />
              <span className="text-sm font-bold text-navy-900 tabular-nums">
                {query.data.currency} {Number(query.data.feeAmount).toLocaleString()}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-navy-900">{query.data.title}</h1>
            <p className="text-sm text-ocean-600">{query.data.provider.organisation.name}</p>
            <p className="text-xs text-slate-600">
              {query.data.location} · {new Date(query.data.startDate).toLocaleDateString()} –{' '}
              {new Date(query.data.endDate).toLocaleDateString()} · Capacity: {query.data.capacity}
            </p>
            <p className="text-sm text-slate-700">{query.data.description}</p>
            <p className="text-xs text-slate-600">
              <strong>Prerequisites:</strong> {query.data.requirements}
            </p>

            <div className="border-t border-surface-border pt-4">
              {!isAuthenticated ? (
                <Link
                  href="/login"
                  className="inline-block rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white"
                >
                  Sign in as Candidate to Apply
                </Link>
              ) : user?.role !== UserRole.CANDIDATE ? (
                <p className="text-xs text-slate-500">
                  Only candidate accounts can enroll in training courses.
                </p>
              ) : query.data.myApplication ? (
                <div className="flex items-center gap-2 text-sm">
                  <span>Application Status:</span>
                  <StatusBadge status={query.data.myApplication.status} />
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyMutation.mutate();
                  }}
                  className="space-y-3"
                >
                  {errorMsg ? (
                    <p className="text-xs text-red-700">{errorMsg}</p>
                  ) : null}
                  <textarea
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    placeholder="Explain your training goals and background (min 10 chars)..."
                    required
                    minLength={10}
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                  <Button type="submit" disabled={applyMutation.isPending}>
                    Apply for Training
                  </Button>
                </form>
              )}
            </div>
          </Card>
        )}
      </div>
    </PublicShell>
  );
}

