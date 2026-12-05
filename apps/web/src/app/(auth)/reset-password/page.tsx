'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ResetPasswordSchema } from '@marinex/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card } from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ token: string; newPassword: string }>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: { token: initialToken },
  });

  const mutation = useMutation({
    mutationFn: (data: { token: string; newPassword: string }) =>
      apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => {
      setErrorMsg(null);
      setMessage(res.message);
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Unable to reset password');
    },
  });

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 sm:p-8">
        <h1 className="text-xl font-bold text-navy-900">Choose a New Password</h1>

        {message ? (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {message}{' '}
            <Link href="/login" className="font-semibold underline">
              Sign in now
            </Link>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="mt-6 space-y-4">
          <div>
            <label htmlFor="token" className="block text-sm font-medium text-navy-900">
              Reset Token
            </label>
            <input
              id="token"
              type="text"
              {...register('token')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
            />
            {errors.token ? (
              <p className="mt-1 text-xs text-red-700">{errors.token.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-navy-900">
              New Password
            </label>
            <input
              id="newPassword"
              type="password"
              {...register('newPassword')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
            />
            {errors.newPassword ? (
              <p className="mt-1 text-xs text-red-700">{errors.newPassword.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="p-10 text-center text-sm">Loading...</div>}>
        <ResetPasswordInner />
      </Suspense>
    </PublicShell>
  );
}

