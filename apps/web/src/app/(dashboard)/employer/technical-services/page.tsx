'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTechnicalServiceRequestInput,
  CreateTechnicalServiceRequestSchema,
  SensitivityLevel,
  ServiceUrgency,
  UserRole,
} from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Button, Card, StatusBadge } from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

interface CategoryOption {
  id: string;
  name: string;
}

interface ReqRow {
  id: string;
  title: string;
  urgency: string;
  status: string;
  equipmentType: string;
  category: { name: string };
}

export default function EmployerTechnicalServicesPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const catsQuery = useQuery<{ data: CategoryOption[] }>({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ data: CategoryOption[] }>('/skills/categories'),
  });

  const mineQuery = useQuery<{ data: ReqRow[] }>({
    queryKey: ['employer', 'tech-requests'],
    queryFn: () => apiFetch<{ data: ReqRow[] }>('/technical-services/requests?mine=true'),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTechnicalServiceRequestInput>({
    resolver: zodResolver(CreateTechnicalServiceRequestSchema),
    defaultValues: {
      urgency: ServiceUrgency.MEDIUM,
      sensitivityLevel: SensitivityLevel.RESTRICTED_ORG,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTechnicalServiceRequestInput) =>
      apiFetch('/technical-services/requests', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      reset();
      setErrorMsg(null);
      setFeedback('Technical service request created.');
      queryClient.invalidateQueries({ queryKey: ['employer', 'tech-requests'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Creation failed'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Technical Service Requests</h1>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-navy-900">New Technical Service Request</h2>
          {feedback ? (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              {feedback}
            </div>
          ) : null}
          {errorMsg ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {errorMsg}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit((data) => createMutation.mutate(data))}
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label htmlFor="ts-title" className="block text-sm font-medium text-navy-900">
                Request Title
              </label>
              <input
                id="ts-title"
                {...register('title')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
              {errors.title ? <p className="mt-1 text-xs text-red-700">{errors.title.message}</p> : null}
            </div>

            <div>
              <label htmlFor="ts-cat" className="block text-sm font-medium text-navy-900">
                Service Category
              </label>
              <select
                id="ts-cat"
                {...register('categoryId')}
                className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                <option value="">Select category...</option>
                {(catsQuery.data?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ts-equip" className="block text-sm font-medium text-navy-900">
                Equipment / System Type
              </label>
              <input
                id="ts-equip"
                {...register('equipmentType')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ts-urgency" className="block text-sm font-medium text-navy-900">
                Urgency
              </label>
              <select
                id="ts-urgency"
                {...register('urgency')}
                className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                {Object.values(ServiceUrgency).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ts-sens" className="block text-sm font-medium text-navy-900">
                Sensitivity Level
              </label>
              <select
                id="ts-sens"
                {...register('sensitivityLevel')}
                className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                {Object.values(SensitivityLevel).map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ts-loc" className="block text-sm font-medium text-navy-900">
                Location
              </label>
              <input
                id="ts-loc"
                {...register('location')}
                placeholder="e.g. Kilindini Creek, Mombasa"
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ts-exp" className="block text-sm font-medium text-navy-900">
                Required Expertise
              </label>
              <input
                id="ts-exp"
                {...register('requiredExpertise')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ts-desc" className="block text-sm font-medium text-navy-900">
                Public Coordination Summary
              </label>
              <textarea
                id="ts-desc"
                rows={3}
                {...register('description')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ts-rest" className="block text-sm font-medium text-navy-900">
                Restricted Details (Only visible to assigned provider &amp; your org)
              </label>
              <textarea
                id="ts-rest"
                rows={2}
                {...register('restrictedDetails')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                Create Service Request
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-navy-900">Organisation Service Requests</h2>
          <div className="mt-3 space-y-2">
            {(mineQuery.data?.data ?? []).map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-surface-border p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <Link
                    href={`/technical-services/${req.id}`}
                    className="font-semibold text-navy-900 hover:text-ocean-600"
                  >
                    {req.title}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {req.category.name} · {req.equipmentType}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={req.urgency} />
                  <StatusBadge status={req.status} />
                  <Link
                    href={`/technical-services/${req.id}`}
                    className="rounded-lg bg-ocean-600 px-3 py-1 text-xs font-medium text-white"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}

