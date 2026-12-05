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

export default function EmployerApplicationsPage() {
  const query = useQuery<{ data: EmployerAppRecord[] }>({
    queryKey: ['employer', 'applications'],
    queryFn: () => apiFetch<{ data: EmployerAppRecord[] }>('/applications/employer'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Applications Received</h1>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Failed to load applications." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No applications yet"
            description="Applications to your published opportunities will appear here."
          />
        ) : (
          <div className="space-y-4">
            {query.data?.data.map((app) => (
              <EmployerApplicationCard
                key={app.id}
                app={app}
                invalidateKeys={[['employer', 'applications'], ['employer', 'shortlist']]}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

