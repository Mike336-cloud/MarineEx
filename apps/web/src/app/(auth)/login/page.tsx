'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoginInput, LoginSchema } from '@marinex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Anchor } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card } from '@/components/ui/primitives';
import { AuthUser, getDashboardPathForRole } from '@/hooks/use-auth';
import { ApiError, apiFetch } from '@/lib/api-client';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: (data: LoginInput) =>
      apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], { user: res.user });
      const next = searchParams.get('next');
      if (next && next.startsWith('/')) {
        router.push(next);
      } else {
        router.push(getDashboardPathForRole(res.user.role));
      }
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Unable to sign in');
    },
  });

  const demoQuickFill = (email: string) => {
    setValue('email', email);
    setValue('password', 'MaritimeDemo!2026');
    setServerError(null);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2 text-navy-900">
          <Anchor className="h-5 w-5 text-ocean-600" />
          <h1 className="text-xl font-bold">Sign in to Marinex</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Access your maritime talent, employer, provider, or admin workspace.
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
            loginMutation.mutate(data);
          })}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-navy-900">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
            />
            {errors.email ? (
              <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>
            ) : null}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-navy-900">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-ocean-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
            />
            {errors.password ? (
              <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to Marinex?{' '}
          <Link href="/register" className="font-medium text-ocean-600 hover:underline">
            Create an account
          </Link>
        </p>

        {process.env.NEXT_PUBLIC_SHOW_DEMO_BANNER === 'true' ? (
          <div className="mt-6 border-t border-surface-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Demo Quick-Fill (Local Dev Only)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => demoQuickFill('juma.otieno@candidate.demo')}
              >
                Candidate Demo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => demoQuickFill('hr@coastlinemarine.demo')}
              >
                Employer Demo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => demoQuickFill('dispatch@oceanworkstech.demo')}
              >
                Service Provider
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => demoQuickFill('admissions@coastalskills.demo')}
              >
                Training Provider
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="col-span-2"
                onClick={() => demoQuickFill('admin@marinex.demo')}
              >
                Administrator Demo
              </Button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="p-10 text-center text-sm">Loading...</div>}>
        <LoginFormInner />
      </Suspense>
    </PublicShell>
  );
}

