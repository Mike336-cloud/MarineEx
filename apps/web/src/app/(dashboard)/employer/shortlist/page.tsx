'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import {
  EmployerApplicationCard,
  EmployerAppRecord,
} from '@/features/applications/employer-application-card';
import { apiFetch } from '@/lib/api-client';

export default function EmployerShortlistPage() {
  const query = useQuery<{ data: EmployerAppRecord[] }>({
    queryKey: ['employer', 'shortlist'],
    queryFn: () => apiFetch<{ data: EmployerAppRecord[] }>('/applications/shortlist'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Shortlisted Candidates</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Failed to load shortlist." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No shortlisted candidates"
            description="Shortlist promising applicants from your Applications queue."
          />
        ) : (
          <div className="space-y-4">
            {query.data?.data.map((app) => (
              <EmployerApplicationCard
                key={app.id}
                app={app}
                invalidateKeys={[['employer', 'shortlist'], ['employer', 'applications']]}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

