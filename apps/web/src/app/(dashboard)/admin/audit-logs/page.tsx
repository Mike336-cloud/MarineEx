'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Card, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor: { fullName: string; email: string; role: string } | null;
}

export default function AdminAuditLogsPage() {
  const query = useQuery<{ data: AuditRow[] }>({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => apiFetch<{ data: AuditRow[] }>('/admin/audit-logs'),
  });

  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Immutable Audit Logs</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {(query.data?.data ?? []).map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 tabular-nums text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-navy-900">{log.action}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {log.entityType} ({log.entityId})
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {log.actor ? `${log.actor.fullName} (${log.actor.role})` : 'System'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}

