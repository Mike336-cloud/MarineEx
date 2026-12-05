'use client';

import { UserRole } from '@marinex/shared';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { EngagementDetailView } from '@/features/engagements/engagement-detail-view';

export default function CandidateEngagementDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-4">
        <Link href="/candidate/engagements" className="text-xs text-ocean-600 hover:underline">
          ← Back to My Engagements
        </Link>
        <EngagementDetailView engagementId={params.id} />
      </div>
    </DashboardShell>
  );
}

