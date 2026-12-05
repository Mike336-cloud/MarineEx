'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import {
  EmployerApplicationCard,
  EmployerAppRecord,
} from '@/features/applications/employer-application-card';
import { apiFetch } from '@/lib/api-client';

export default function OpportunityApplicationsPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery<{ opportunity: { id: string; title: string }; data: EmployerAppRecord[] }>({
    queryKey: ['employer', 'opp-apps', params.id],
    queryFn: () =>
      apiFetch<{ opportunity: { id: string; title: string }; data: EmployerAppRecord[] }>(
        `/applications/opportunity/${params.id}`,
      ),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <div>
          <Link href="/employer/opportunities" className="text-xs text-ocean-600 hover:underline">
            ← Back to Manage Opportunities
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">
            Applications: {query.data?.opportunity.title ?? '...'}
          </h1>
        </div>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Unable to load applications for this opportunity." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No applicants yet"
            description="Once candidates submit proposals to this posting, you can shortlist and send offers here."
          />
        ) : (
          <div className="space-y-4">
            {query.data?.data.map((app) => (
              <EmployerApplicationCard
                key={app.id}
                app={app}
                invalidateKeys={[
                  ['employer', 'opp-apps', params.id],
                  ['employer', 'applications'],
                  ['employer', 'shortlist'],
                ]}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

