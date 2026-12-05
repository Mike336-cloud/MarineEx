'use client';

import { UserRole } from '@marinex/shared';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { TRAINING_PROVIDER_NAV } from '@/components/layout/nav-configs';
import { NotificationsView } from '@/features/notifications/notifications-view';

export default function TrainingProviderNotificationsPage() {
  return (
    <DashboardShell
      allowedRoles={[UserRole.TRAINING_PROVIDER]}
      title="Training Provider"
      navItems={TRAINING_PROVIDER_NAV}
    >
      <NotificationsView />
    </DashboardShell>
  );
}

