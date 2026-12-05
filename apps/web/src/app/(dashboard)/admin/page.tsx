'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Card, ErrorState, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface AdminOverview {
  totalUsers: number;
  totalOrgs: number;
  pendingVerifications: number;
  publishedOpportunities: number;
  activeEngagements: number;
  openDisputes: number;
  openReports: number;
  pendingKnowledge: number;
}

export default function AdminDashboardPage() {
  const query = useQuery<AdminOverview>({
    queryKey: ['admin', 'overview'],
    queryFn: () => apiFetch<AdminOverview>('/admin/overview'),
  });

  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Administration Overview</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError || !query.data ? (
          <ErrorState message="Could not load administrative overview." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="mt-1 text-2xl font-bold text-navy-900 tabular-nums">
                {query.data.totalUsers}
              </p>
              <Link href="/admin/users" className="mt-2 inline-block text-xs text-ocean-600 hover:underline">
                Manage Users →
              </Link>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Pending Verifications</p>
              <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
                {query.data.pendingVerifications}
              </p>
              <Link href="/admin/verifications" className="mt-2 inline-block text-xs text-ocean-600 hover:underline">
                Review Queue →
              </Link>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Published Opportunities</p>
              <p className="mt-1 text-2xl font-bold text-navy-900 tabular-nums">
                {query.data.publishedOpportunities}
              </p>
              <Link href="/admin/opportunities" className="mt-2 inline-block text-xs text-ocean-600 hover:underline">
                Moderate Listings →
              </Link>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Open Disputes / Reports</p>
              <p className="mt-1 text-2xl font-bold text-red-700 tabular-nums">
                {query.data.openDisputes + query.data.openReports}
              </p>
              <Link href="/admin/reports" className="mt-2 inline-block text-xs text-ocean-600 hover:underline">
                Review Cases →
              </Link>
            </Card>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

