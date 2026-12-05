'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';

interface MyProfile {
  headline: string;
  location: string;
  verificationStatus: string;
  skills: Array<{ id: string }>;
  qualifications: Array<{ id: string }>;
  portfolioItems: Array<{ id: string }>;
  availability: { status: string } | null;
}

export default function CandidateDashboardPage() {
  const { user } = useAuth();
  const profileQuery = useQuery<MyProfile>({
    queryKey: ['candidate', 'profile'],
    queryFn: () => apiFetch<MyProfile>('/profiles/me'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              Welcome, {user?.fullName ?? 'Candidate'}
            </h1>
            <p className="text-sm text-slate-600">
              Manage your maritime profile, verified documentation, applications, and active
              engagements.
            </p>
          </div>
          <Link
            href="/opportunities"
            className="inline-flex items-center justify-center rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
          >
            Browse Opportunities
          </Link>
        </div>

        {profileQuery.isLoading ? (
          <LoadingState label="Loading candidate summary..." />
        ) : profileQuery.data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">Profile Verification</p>
                <div className="mt-2">
                  <StatusBadge status={profileQuery.data.verificationStatus} />
                </div>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">Availability</p>
                <div className="mt-2">
                  <StatusBadge status={profileQuery.data.availability?.status ?? 'AVAILABLE'} />
                </div>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">Recorded Skills</p>
                <p className="mt-1 text-2xl font-bold text-navy-900">
                  {profileQuery.data.skills.length}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">Qualifications</p>
                <p className="mt-1 text-2xl font-bold text-navy-900">
                  {profileQuery.data.qualifications.length}
                </p>
              </Card>
            </div>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Profile Snapshot</h2>
              <p className="mt-1 text-sm font-medium text-ocean-600">
                {profileQuery.data.headline}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Base Location: {profileQuery.data.location}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/candidate/profile"
                  className="rounded-lg border border-surface-border px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
                >
                  Edit Profile &amp; Experience
                </Link>
                <Link
                  href="/candidate/skills"
                  className="rounded-lg border border-surface-border px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
                >
                  Manage Skills &amp; Verification
                </Link>
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}

