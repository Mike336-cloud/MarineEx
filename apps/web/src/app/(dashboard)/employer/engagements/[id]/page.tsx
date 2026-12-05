'use client';

import { UserRole } from '@marinex/shared';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { EngagementDetailView } from '@/features/engagements/engagement-detail-view';

export default function EmployerEngagementDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-4">
        <Link href="/employer/engagements" className="text-xs text-ocean-600 hover:underline">
          ← Back to Engagements
        </Link>
        <EngagementDetailView engagementId={params.id} />
      </div>
    </DashboardShell>
  );
}

