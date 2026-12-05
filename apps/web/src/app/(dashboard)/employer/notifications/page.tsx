'use client';

import { UserRole } from '@marinex/shared';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { NotificationsView } from '@/features/notifications/notifications-view';

export default function EmployerNotificationsPage() {
  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <NotificationsView />
    </DashboardShell>
  );
}

