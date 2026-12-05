'use client';

import { DisputeStatus, ReportStatus, UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Button, Card, EmptyState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface ReportsDisputesData {
  reports: Array<{ id: string; reason: string; details: string; status: string; reporter: { fullName: string } }>;
  disputes: Array<{
    id: string;
    reason: string;
    details: string;
    status: string;
    engagement: { title: string };
    raisedBy: { fullName: string };
  }>;
}

export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const query = useQuery<ReportsDisputesData>({
    queryKey: ['admin', 'reports-disputes'],
    queryFn: () => apiFetch<ReportsDisputesData>('/admin/reports-disputes'),
  });

  const resolveDisputeMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/admin/disputes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: DisputeStatus.RESOLVED,
          resolutionNotes: 'Reviewed by platform administration.',
        }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'reports-disputes'] }),
  });

  const resolveReportMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: ReportStatus.RESOLVED,
          resolutionNotes: 'Reviewed and closed by administrator.',
        }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'reports-disputes'] }),
  });

  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Reports &amp; Disputes</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : (
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-navy-900">Engagement Disputes</h2>
              {(query.data?.disputes.length ?? 0) === 0 ? (
                <EmptyState title="No open disputes" description="Engagement disputes appear here." />
              ) : (
                query.data?.disputes.map((d) => (
                  <Card key={d.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-navy-900">
                        {d.engagement.title} — {d.reason}
                      </p>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-xs text-slate-600">Raised by {d.raisedBy.fullName}</p>
                    <p className="text-sm text-slate-700">{d.details}</p>
                    {d.status === 'OPEN' ? (
                      <Button size="sm" onClick={() => resolveDisputeMutation.mutate(d.id)}>
                        Mark Resolved
                      </Button>
                    ) : null}
                  </Card>
                ))
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-navy-900">User Reports</h2>
              {(query.data?.reports.length ?? 0) === 0 ? (
                <EmptyState title="No reports filed" description="User moderation reports appear here." />
              ) : (
                query.data?.reports.map((r) => (
                  <Card key={r.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-navy-900">{r.reason}</p>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-xs text-slate-600">Reported by {r.reporter.fullName}</p>
                    <p className="text-sm text-slate-700">{r.details}</p>
                    {r.status === 'OPEN' ? (
                      <Button size="sm" onClick={() => resolveReportMutation.mutate(r.id)}>
                        Resolve Report
                      </Button>
                    ) : null}
                  </Card>
                ))
              )}
            </section>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

