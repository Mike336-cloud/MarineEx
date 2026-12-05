'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api-client';

export interface AuthOrg {
  id: string;
  name: string;
  slug: string;
  type: string;
  memberRole: string;
  verificationStatus: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: string;
  organisations: AuthOrg[];
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case UserRole.ADMIN:
      return '/admin';
    case UserRole.EMPLOYER:
      return '/employer';
    case UserRole.TRAINING_PROVIDER:
      return '/training-provider';
    case UserRole.SERVICE_PROVIDER:
      return '/services';
    case UserRole.CANDIDATE:
    default:
      return '/candidate';
  }
}

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const meQuery = useQuery<{ user: AuthUser } | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await apiFetch<{ user: AuthUser }>('/auth/me');
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiFetch('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.invalidateQueries();
      router.push('/login');
    },
  });

  return {
    user: meQuery.data?.user ?? null,
    isLoading: meQuery.isLoading,
    isAuthenticated: Boolean(meQuery.data?.user),
    logout: () => logoutMutation.mutate(),
    isLoggingOut: logoutMutation.isPending,
    refetchUser: meQuery.refetch,
  };
}

