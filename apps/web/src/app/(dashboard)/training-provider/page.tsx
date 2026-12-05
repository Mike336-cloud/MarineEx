'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTrainingOpportunityInput,
  CreateTrainingOpportunitySchema,
  TrainingApplicationStatus,
  TrainingDeliveryMode,
  UserRole,
} from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { TRAINING_PROVIDER_NAV } from '@/components/layout/nav-configs';
import { Button, Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface ProviderWorkspace {
  provider: {
    id: string;
    organisation: { name: string };
    opportunities: Array<{
      id: string;
      title: string;
      deliveryMode: string;
      applications: Array<{
        id: string;
        status: string;
        motivation: string;
        applicant: { id: string; fullName: string; email: string };
      }>;
      records: Array<{
        id: string;
        completionStatus: string;
        certificateRef: string | null;
        trainee: { id: string; fullName: string };
      }>;
    }>;
  } | null;
}

export default function TrainingProviderDashboardPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);

  const query = useQuery<ProviderWorkspace>({
    queryKey: ['training-provider', 'workspace'],
    queryFn: () => apiFetch<ProviderWorkspace>('/training/provider/workspace'),
  });

  const { register, handleSubmit, reset } = useForm<CreateTrainingOpportunityInput>({
    resolver: zodResolver(CreateTrainingOpportunitySchema),
    defaultValues: {
      deliveryMode: TrainingDeliveryMode.PRACTICAL_WORKSHOP,
      startDate: '2027-05-01',
      endDate: '2027-05-05',
      capacity: 20,
      feeAmount: 15000,
      currency: 'KES',
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTrainingOpportunityInput) =>
      apiFetch('/training', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      reset();
      setFeedback('Training opportunity published.');
      queryClient.invalidateQueries({ queryKey: ['training-provider', 'workspace'] });
    },
  });

  const decideMutation = useMutation({
    mutationFn: ({ appId, status }: { appId: string; status: TrainingApplicationStatus }) =>
      apiFetch(`/training/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['training-provider', 'workspace'] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ trnId, traineeId }: { trnId: string; traineeId: string }) =>
      apiFetch(`/training/${trnId}/records`, {
        method: 'POST',
        body: JSON.stringify({
          traineeId,
          certificateRef: `TRN-${Date.now()}`,
          notes: 'Completed course attendance and assessment.',
        }),
      }),
    onSuccess: () => {
      setFeedback('Training completion recorded.');
      queryClient.invalidateQueries({ queryKey: ['training-provider', 'workspace'] });
    },
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.TRAINING_PROVIDER]}
      title="Training Provider"
      navItems={TRAINING_PROVIDER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Training Provider Portal</h1>
        {feedback ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {feedback}
          </div>
        ) : null}

        <Card className="p-6">
          <h2 className="text-base font-semibold text-navy-900">Publish Training Course</h2>
          <form
            onSubmit={handleSubmit((data) => createMutation.mutate(data))}
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            <input
              {...register('title')}
              placeholder="Course title"
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <select
              {...register('deliveryMode')}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              {Object.values(TrainingDeliveryMode).map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <input
              {...register('location')}
              placeholder="Location (e.g. Nyali, Mombasa)"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="date"
              {...register('startDate')}
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="date"
              {...register('endDate')}
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="number"
              {...register('capacity')}
              placeholder="Capacity"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="number"
              {...register('feeAmount')}
              placeholder="Fee (KES)"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              {...register('requirements')}
              placeholder="Entry requirements"
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <textarea
              {...register('description')}
              placeholder="Course overview and curriculum..."
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <div>
              <Button type="submit" disabled={createMutation.isPending}>
                Publish Course
              </Button>
            </div>
          </form>
        </Card>

        {query.isLoading ? (
          <LoadingState />
        ) : (
          <div className="space-y-4">
            {(query.data?.provider?.opportunities ?? []).map((course) => (
              <Card key={course.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-navy-900">{course.title}</h3>
                  <StatusBadge status={course.deliveryMode} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600">Trainee Applications</p>
                  <div className="mt-2 space-y-2">
                    {course.applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-surface-border p-2.5 text-xs"
                      >
                        <div>
                          <strong>{app.applicant.fullName}</strong> ({app.applicant.email})
                          <p className="text-slate-600">{app.motivation}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={app.status} />
                          {app.status === TrainingApplicationStatus.APPLIED ? (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  decideMutation.mutate({
                                    appId: app.id,
                                    status: TrainingApplicationStatus.ADMITTED,
                                  })
                                }
                              >
                                Admit
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() =>
                                  decideMutation.mutate({
                                    appId: app.id,
                                    status: TrainingApplicationStatus.REJECTED,
                                  })
                                }
                              >
                                Reject
                              </Button>
                            </>
                          ) : null}
                          {app.status === TrainingApplicationStatus.ADMITTED ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                completeMutation.mutate({
                                  trnId: course.id,
                                  traineeId: app.applicant.id,
                                })
                              }
                            >
                              Record Completion
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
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

