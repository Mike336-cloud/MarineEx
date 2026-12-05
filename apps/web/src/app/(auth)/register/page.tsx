'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterInput, RegisterSchema, UserRole } from '@marinex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card } from '@/components/ui/primitives';
import { AuthUser, getDashboardPathForRole } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      role: UserRole.CANDIDATE,
    },
  });

  const selectedRole = watch('role');

  const registerMutation = useMutation({
    mutationFn: (data: RegisterInput) =>
      apiFetch<{ user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], { user: res.user });
      router.push(getDashboardPathForRole(res.user.role));
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Registration failed');
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-lg px-4 py-12">
        <Card className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-navy-900">Create a Marinex Account</h1>
          <p className="mt-1 text-sm text-slate-600">
            Accounts provide workspace access only and do not automatically certify maritime
            competence.
          </p>

          {serverError ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {serverError}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit((data) => {
              setServerError(null);
              registerMutation.mutate(data);
            })}
            className="mt-6 space-y-4"
          >
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-navy-900">
                Account Type
              </label>
              <select
                id="role"
                {...register('role')}
                className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              >
                <option value={UserRole.CANDIDATE}>
                  Maritime Candidate / Learner / Professional
                </option>
                <option value={UserRole.EMPLOYER}>Maritime Employer / Organisation</option>
                <option value={UserRole.TRAINING_PROVIDER}>Maritime Training Provider</option>
                <option value={UserRole.SERVICE_PROVIDER}>Technical Service Provider</option>
              </select>
            </div>

            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-navy-900">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                {...register('fullName')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
              {errors.fullName ? (
                <p className="mt-1 text-xs text-red-700">{errors.fullName.message}</p>
              ) : null}
            </div>

            {selectedRole !== UserRole.CANDIDATE ? (
              <div>
                <label
                  htmlFor="organisationName"
                  className="block text-sm font-medium text-navy-900"
                >
                  Organisation Name
                </label>
                <input
                  id="organisationName"
                  type="text"
                  {...register('organisationName')}
                  placeholder="e.g. Kilindini Marine Operations"
                  className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
                />
                {errors.organisationName ? (
                  <p className="mt-1 text-xs text-red-700">{errors.organisationName.message}</p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-navy-900">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                {...register('email')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-navy-900">
                Password
              </label>
              <input
                id="password"
                type="password"
                {...register('password')}
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Minimum 8 characters with uppercase, lowercase, and a number.
              </p>
              {errors.password ? (
                <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link href="/login" className="font-medium text-ocean-600 hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </PublicShell>
  );
}

