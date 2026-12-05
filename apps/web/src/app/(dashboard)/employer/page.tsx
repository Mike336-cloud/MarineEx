'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';

interface OrgMembershipItem {
  organisation: {
    id: string;
    name: string;
    location: string;
    type: string;
    verificationStatus: string;
  };
  memberRole: string;
}

export default function EmployerDashboardPage() {
  const { user } = useAuth();
  const orgQuery = useQuery<{ data: OrgMembershipItem[] }>({
    queryKey: ['organisations', 'mine'],
    queryFn: () => apiFetch<{ data: OrgMembershipItem[] }>('/organisations/mine'),
  });

  const primaryOrg = orgQuery.data?.data[0]?.organisation;

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              Employer Dashboard — {user?.fullName}
            </h1>
            <p className="text-sm text-slate-600">
              Post maritime opportunities, shortlist candidates, manage engagements, and coordinate
              technical services.
            </p>
          </div>
          <Link
            href="/employer/opportunities/new"
            className="inline-flex items-center justify-center rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
          >
            Post Opportunity
          </Link>
        </div>

        {orgQuery.isLoading ? (
          <LoadingState />
        ) : primaryOrg ? (
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-navy-900">{primaryOrg.name}</h2>
                <p className="text-xs text-slate-600">
                  {primaryOrg.type.replace(/_/g, ' ')} · {primaryOrg.location}
                </p>
              </div>
              <StatusBadge status={primaryOrg.verificationStatus} />
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/employer/organisation"
                className="rounded-lg border border-surface-border px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
              >
                Organisation Profile &amp; Verification
              </Link>
              <Link
                href="/employer/opportunities"
                className="rounded-lg border border-surface-border px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
              >
                Manage Opportunities
              </Link>
              <Link
                href="/employer/technical-services"
                className="rounded-lg border border-surface-border px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
              >
                Technical Service Requests
              </Link>
            </div>
          </Card>
        ) : null}
      </div>
    </DashboardShell>
  );
}

