'use client';

import { UserRole } from '@marinex/shared';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Card } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';

export default function CandidateSettingsPage() {
  const { user } = useAuth();
  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <Card className="p-6">
        <h1 className="text-xl font-bold text-navy-900">Account Settings</h1>
        <dl className="mt-4 space-y-2 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Full Name</dt>
            <dd className="font-medium text-navy-900">{user?.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email</dt>
            <dd className="font-medium text-navy-900">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role</dt>
            <dd className="font-medium text-navy-900">{user?.role}</dd>
          </div>
        </dl>
        <div className="mt-6">
          <Link
            href="/forgot-password"
            className="inline-block rounded-lg border border-surface-border px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50"
          >
            Request Password Reset
          </Link>
        </div>
      </Card>
    </DashboardShell>
  );
}

