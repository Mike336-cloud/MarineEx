'use client';

import { UserRole } from '@marinex/shared';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { NotificationsView } from '@/features/notifications/notifications-view';

export default function CandidateNotificationsPage() {
  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <NotificationsView />
    </DashboardShell>
  );
}

