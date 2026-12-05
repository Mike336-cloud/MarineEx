'use client';

import { ModerationStatus, UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Button, Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface OppModRow {
  id: string;
  title: string;
  status: string;
  moderationStatus: ModerationStatus;
  organisation: { name: string };
}

export default function AdminOpportunitiesPage() {
  const queryClient = useQueryClient();
  const query = useQuery<{ data: OppModRow[] }>({
    queryKey: ['admin', 'opportunities'],
    queryFn: () => apiFetch<{ data: OppModRow[] }>('/admin/opportunities'),
  });

  const modMutation = useMutation({
    mutationFn: ({ id, moderationStatus }: { id: string; moderationStatus: ModerationStatus }) =>
      apiFetch(`/admin/opportunities/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({
          moderationStatus,
          reason: `Moderated as ${moderationStatus} by platform administration`,
        }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'opportunities'] }),
  });

  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Opportunity Moderation</h1>
        {query.isLoading ? (
          <LoadingState />
        ) : (
          <div className="space-y-3">
            {(query.data?.data ?? []).map((opp) => (
              <Card key={opp.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-semibold text-navy-900">{opp.title}</p>
                  <p className="text-xs text-slate-600">{opp.organisation.name}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={opp.status} />
                  <StatusBadge status={opp.moderationStatus} />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      modMutation.mutate({ id: opp.id, moderationStatus: ModerationStatus.APPROVED })
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      modMutation.mutate({ id: opp.id, moderationStatus: ModerationStatus.FLAGGED })
                    }
                  >
                    Flag
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

