'use client';

import { UserRole } from '@marinex/shared';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SERVICE_PROVIDER_NAV } from '@/components/layout/nav-configs';
import { NotificationsView } from '@/features/notifications/notifications-view';

export default function ServiceProviderNotificationsPage() {
  return (
    <DashboardShell
      allowedRoles={[UserRole.SERVICE_PROVIDER]}
      title="Service Provider Portal"
      navItems={SERVICE_PROVIDER_NAV}
    >
      <NotificationsView />
    </DashboardShell>
  );
}

