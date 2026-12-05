'use client';

import { UserRole, VerificationTargetType } from '@marinex/shared';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { VerificationQueue } from '@/features/admin/verification-queue';

export default function AdminQualificationsPage() {
  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <VerificationQueue
        title="Qualification & Certificate Verification Queue"
        targetTypes={[
          VerificationTargetType.QUALIFICATION,
          VerificationTargetType.CERTIFICATE,
          VerificationTargetType.IDENTITY,
        ]}
      />
    </DashboardShell>
  );
}

