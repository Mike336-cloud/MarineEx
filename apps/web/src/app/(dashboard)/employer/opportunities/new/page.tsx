'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CompensationType,
  CreateOpportunityInput,
  CreateOpportunitySchema,
  OpportunityType,
  UserRole,
  WorkMode,
} from '@marinex/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Button, Card } from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

interface SkillOption {
  id: string;
  name: string;
}

export default function NewOpportunityPage() {
  const router = useRouter();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const skillsQuery = useQuery<{ data: SkillOption[] }>({
    queryKey: ['skills'],
    queryFn: () => apiFetch<{ data: SkillOption[] }>('/skills'),
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateOpportunityInput>({
    resolver: zodResolver(CreateOpportunitySchema),
    defaultValues: {
      opportunityType: OpportunityType.GRADUATE_OPPORTUNITY,
      workMode: WorkMode.ONSITE,
      compensationType: CompensationType.MONTHLY_SALARY,
      currency: 'KES',
      applicationDeadline: '2027-06-30',
      publishNow: true,
      skillIds: [],
    },
  });

  const toggleSkill = (id: string) => {
    const next = selectedSkills.includes(id)
      ? selectedSkills.filter((x) => x !== id)
      : [...selectedSkills, id];
    setSelectedSkills(next);
    setValue('skillIds', next, { shouldValidate: true });
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateOpportunityInput) =>
      apiFetch('/opportunities', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => router.push('/employer/opportunities'),
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : 'Failed to create opportunity'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <Card className="p-6">
        <h1 className="text-2xl font-bold text-navy-900">Create Maritime Opportunity</h1>
        {errorMsg ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="mt-6 grid gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <label htmlFor="title" className="block text-sm font-medium text-navy-900">
              Opportunity Title
            </label>
            <input
              id="title"
              {...register('title')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            {errors.title ? <p className="mt-1 text-xs text-red-700">{errors.title.message}</p> : null}
          </div>

          <div>
            <label htmlFor="opportunityType" className="block text-sm font-medium text-navy-900">
              Opportunity Type
            </label>
            <select
              id="opportunityType"
              {...register('opportunityType')}
              className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              {Object.values(OpportunityType).map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="workMode" className="block text-sm font-medium text-navy-900">
              Work Mode
            </label>
            <select
              id="workMode"
              {...register('workMode')}
              className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              {Object.values(WorkMode).map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="location" className="block text-sm font-medium text-navy-900">
              Location
            </label>
            <input
              id="location"
              {...register('location')}
              placeholder="e.g. Mombasa Island, Kenya"
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-navy-900">
              Duration
            </label>
            <input
              id="duration"
              {...register('duration')}
              placeholder="e.g. 6 months"
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="schedule" className="block text-sm font-medium text-navy-900">
              Schedule
            </label>
            <input
              id="schedule"
              {...register('schedule')}
              placeholder="e.g. Mon-Fri, 08:00-17:00 EAT"
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="applicationDeadline" className="block text-sm font-medium text-navy-900">
              Application Deadline
            </label>
            <input
              id="applicationDeadline"
              type="date"
              {...register('applicationDeadline')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="compensationType" className="block text-sm font-medium text-navy-900">
              Compensation Type
            </label>
            <select
              id="compensationType"
              {...register('compensationType')}
              className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              {Object.values(CompensationType).map((c) => (
                <option key={c} value={c}>
                  {c.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="compensationMin" className="block text-sm font-medium text-navy-900">
                Min (KES)
              </label>
              <input
                id="compensationMin"
                type="number"
                {...register('compensationMin')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="compensationMax" className="block text-sm font-medium text-navy-900">
                Max (KES)
              </label>
              <input
                id="compensationMax"
                type="number"
                {...register('compensationMax')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-sm font-medium text-navy-900">
              Description
            </label>
            <textarea
              id="description"
              rows={4}
              {...register('description')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-red-700">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="qualificationRequirements"
              className="block text-sm font-medium text-navy-900"
            >
              Qualification Requirements
            </label>
            <input
              id="qualificationRequirements"
              {...register('qualificationRequirements')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="deliverablesSummary" className="block text-sm font-medium text-navy-900">
              Expected Deliverables
            </label>
            <input
              id="deliverablesSummary"
              {...register('deliverablesSummary')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="supervisionRequirements"
              className="block text-sm font-medium text-navy-900"
            >
              Supervision Requirements
            </label>
            <input
              id="supervisionRequirements"
              {...register('supervisionRequirements')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="safetyRequirements" className="block text-sm font-medium text-navy-900">
              Safety Requirements
            </label>
            <input
              id="safetyRequirements"
              {...register('safetyRequirements')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <span className="block text-sm font-medium text-navy-900">Required Skills</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {(skillsQuery.data?.data ?? []).map((s) => {
                const active = selectedSkills.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSkill(s.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      active
                        ? 'border-ocean-600 bg-ocean-50 text-ocean-600'
                        : 'border-surface-border bg-white text-slate-700'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
            {errors.skillIds ? (
              <p className="mt-1 text-xs text-red-700">{errors.skillIds.message}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2 flex items-center gap-2">
            <input id="publishNow" type="checkbox" {...register('publishNow')} />
            <label htmlFor="publishNow" className="text-sm text-slate-700">
              Publish immediately to marketplace
            </label>
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create Opportunity'}
            </Button>
          </div>
        </form>
      </Card>
    </DashboardShell>
  );
}

