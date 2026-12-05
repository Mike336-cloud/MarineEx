'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ForgotPasswordSchema } from '@marinex/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(ForgotPasswordSchema),
  });

  const mutation = useMutation({
    mutationFn: (data: { email: string }) =>
      apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => setDoneMessage(res.message),
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-md px-4 py-12">
        <Card className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-navy-900">Reset Password</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your account email. In local development, the reset link is logged in the API
            console.
          </p>

          {doneMessage ? (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              {doneMessage}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit((data) => mutation.mutate(data))}
            className="mt-6 space-y-4"
          >
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-navy-900">
                Email address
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
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Sending...' : 'Request Reset Link'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            <Link href="/login" className="font-medium text-ocean-600 hover:underline">
              Back to Sign in
            </Link>
          </p>
        </Card>
      </div>
    </PublicShell>
  );
}

