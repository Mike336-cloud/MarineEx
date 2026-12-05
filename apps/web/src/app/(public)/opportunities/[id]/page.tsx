'use client';

import { CreateApplicationSchema, MARITIME_DISCLAIMER, UserRole } from '@marinex/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Calendar, MapPin, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

interface OpportunityDetail {
  id: string;
  title: string;
  description: string;
  opportunityType: string;
  location: string;
  workMode: string;
  duration: string;
  schedule: string;
  compensationType: string;
  compensationMin: string | null;
  compensationMax: string | null;
  currency: string;
  applicationDeadline: string;
  qualificationRequirements: string;
  deliverablesSummary: string;
  supervisionRequirements: string;
  safetyRequirements: string;
  status: string;
  isSaved: boolean;
  myApplicationId: string | null;
  organisation: {
    id: string;
    name: string;
    location: string;
    description: string;
    verificationStatus: string;
  };
  skills: Array<{ skill: { id: string; name: string } }>;
}

type ApplicationFormValues = z.infer<typeof CreateApplicationSchema>;

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  const oppQuery = useQuery<OpportunityDetail>({
    queryKey: ['opportunity', params.id],
    queryFn: () => apiFetch<OpportunityDetail>(`/opportunities/${params.id}`),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(CreateApplicationSchema),
  });

  const saveMutation = useMutation({
    mutationFn: () => apiFetch<{ saved: boolean }>(`/opportunities/${params.id}/save`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['opportunity', params.id] }),
  });

  const applyMutation = useMutation({
    mutationFn: (data: ApplicationFormValues) =>
      apiFetch(`/applications/opportunity/${params.id}`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      setApplyError(null);
      setApplySuccess('Application and proposal submitted successfully.');
      reset();
      queryClient.invalidateQueries({ queryKey: ['opportunity', params.id] });
    },
    onError: (err) => {
      setApplyError(err instanceof ApiError ? err.message : 'Unable to submit application');
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ocean-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Opportunities
        </Link>

        {oppQuery.isLoading ? (
          <div className="mt-6">
            <LoadingState label="Loading opportunity details..." />
          </div>
        ) : oppQuery.isError || !oppQuery.data ? (
          <div className="mt-6">
            <ErrorState message="Opportunity could not be loaded." onRetry={() => oppQuery.refetch()} />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={oppQuery.data.status} />
                    <StatusBadge status={oppQuery.data.workMode} />
                  </div>
                  {user?.role === UserRole.CANDIDATE ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => saveMutation.mutate()}
                      disabled={saveMutation.isPending}
                    >
                      <Bookmark className="h-4 w-4" />
                      {oppQuery.data.isSaved ? 'Saved' : 'Save Opportunity'}
                    </Button>
                  ) : null}
                </div>

                <h1 className="mt-3 text-2xl font-bold text-navy-900">{oppQuery.data.title}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span className="font-medium text-ocean-600">
                    {oppQuery.data.organisation.name}
                  </span>
                  <StatusBadge status={oppQuery.data.organisation.verificationStatus} />
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {oppQuery.data.location}
                  </span>
                  <span>Duration: {oppQuery.data.duration}</span>
                  <span>Schedule: {oppQuery.data.schedule}</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Deadline: {new Date(oppQuery.data.applicationDeadline).toLocaleDateString()}
                  </span>
                </div>

                <div className="mt-5 space-y-4 text-sm text-slate-700">
                  <div>
                    <h2 className="font-semibold text-navy-900">Scope &amp; Description</h2>
                    <p className="mt-1 leading-relaxed">{oppQuery.data.description}</p>
                  </div>
                  <div>
                    <h2 className="font-semibold text-navy-900">Deliverables</h2>
                    <p className="mt-1">{oppQuery.data.deliverablesSummary}</p>
                  </div>
                  <div>
                    <h2 className="font-semibold text-navy-900">Qualification Requirements</h2>
                    <p className="mt-1">{oppQuery.data.qualificationRequirements}</p>
                  </div>
                  <div>
                    <h2 className="font-semibold text-navy-900">Supervision &amp; Safety</h2>
                    <p className="mt-1">{oppQuery.data.supervisionRequirements}</p>
                    <p className="mt-1 flex items-start gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>{oppQuery.data.safetyRequirements}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {oppQuery.data.skills.map((s) => (
                    <span
                      key={s.skill.id}
                      className="rounded-md bg-ocean-50 px-2.5 py-1 text-xs font-medium text-ocean-600"
                    >
                      {s.skill.name}
                    </span>
                  ))}
                </div>
              </Card>

              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {MARITIME_DISCLAIMER}
              </p>
            </div>

            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-navy-900">Compensation</h2>
                <p className="mt-1 text-lg font-bold text-navy-900 tabular-nums">
                  {oppQuery.data.compensationMin
                    ? `${oppQuery.data.currency} ${Number(oppQuery.data.compensationMin).toLocaleString()}${oppQuery.data.compensationMax ? ` – ${Number(oppQuery.data.compensationMax).toLocaleString()}` : ''}`
                    : oppQuery.data.compensationType.replace(/_/g, ' ')}
                </p>
                <p className="text-xs text-slate-500">
                  {oppQuery.data.compensationType.replace(/_/g, ' ')}
                </p>
              </Card>

              <Card className="p-5">
                <h2 className="text-base font-semibold text-navy-900">Apply for Opportunity</h2>
                {applySuccess ? (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                    {applySuccess}
                  </div>
                ) : null}
                {!isAuthenticated ? (
                  <div className="mt-3 space-y-3 text-sm text-slate-600">
                    <p>Sign in with a candidate account to submit an application and proposal.</p>
                    <Link
                      href={`/login?next=${encodeURIComponent(`/opportunities/${oppQuery.data.id}`)}`}
                      className="inline-block w-full rounded-lg bg-ocean-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-ocean-500"
                    >
                      Sign in to Apply
                    </Link>
                  </div>
                ) : user?.role !== UserRole.CANDIDATE ? (
                  <p className="mt-2 text-xs text-slate-600">
                    Only candidate accounts can submit applications to opportunities.
                  </p>
                ) : oppQuery.data.myApplicationId ? (
                  <div className="mt-3 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    <p>You have already submitted an application for this opportunity.</p>
                    <Link href="/candidate/applications" className="font-semibold underline">
                      View My Applications →
                    </Link>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit((data) => applyMutation.mutate(data))}
                    className="mt-4 space-y-3"
                  >
                    {applyError ? (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                        {applyError}
                      </div>
                    ) : null}

                    <div>
                      <label htmlFor="coverNote" className="block text-xs font-medium text-navy-900">
                        Proposal / Cover Note
                      </label>
                      <textarea
                        id="coverNote"
                        rows={3}
                        {...register('coverNote')}
                        className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                      />
                      {errors.coverNote ? (
                        <p className="mt-1 text-xs text-red-700">{errors.coverNote.message}</p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="relevantExperience"
                        className="block text-xs font-medium text-navy-900"
                      >
                        Relevant Maritime Experience
                      </label>
                      <textarea
                        id="relevantExperience"
                        rows={2}
                        {...register('relevantExperience')}
                        className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                      />
                      {errors.relevantExperience ? (
                        <p className="mt-1 text-xs text-red-700">
                          {errors.relevantExperience.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="availabilityNote"
                        className="block text-xs font-medium text-navy-900"
                      >
                        Availability
                      </label>
                      <input
                        id="availabilityNote"
                        {...register('availabilityNote')}
                        placeholder="e.g. Immediate / within 7 days"
                        className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                      />
                      {errors.availabilityNote ? (
                        <p className="mt-1 text-xs text-red-700">
                          {errors.availabilityNote.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="proposedBudget"
                        className="block text-xs font-medium text-navy-900"
                      >
                        Proposed Budget ({oppQuery.data.currency}, optional)
                      </label>
                      <input
                        id="proposedBudget"
                        type="number"
                        {...register('proposedBudget')}
                        className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={applyMutation.isPending}>
                      {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
                    </Button>
                  </form>
                )}
              </Card>
            </div>
          </div>
        )}
      </div>
    </PublicShell>
  );
}

