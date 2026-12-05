'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Button, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface SavedItem {
  id: string;
  opportunity: {
    id: string;
    title: string;
    location: string;
    opportunityType: string;
    organisation: { name: string };
  };
}

export default function CandidateSavedPage() {
  const queryClient = useQueryClient();
  const query = useQuery<{ data: SavedItem[] }>({
    queryKey: ['opportunities', 'saved'],
    queryFn: () => apiFetch<{ data: SavedItem[] }>('/opportunities/saved'),
  });

  const unsaveMutation = useMutation({
    mutationFn: (oppId: string) => apiFetch(`/opportunities/${oppId}/save`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['opportunities', 'saved'] }),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Saved Opportunities</h1>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Failed to load saved opportunities." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No saved opportunities"
            description="Bookmark interesting roles while browsing the marketplace."
            action={
              <Link
                href="/opportunities"
                className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white"
              >
                Browse Opportunities
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {query.data?.data.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <Link
                    href={`/opportunities/${item.opportunity.id}`}
                    className="font-semibold text-navy-900 hover:text-ocean-600"
                  >
                    {item.opportunity.title}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {item.opportunity.organisation.name} · {item.opportunity.location}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/opportunities/${item.opportunity.id}`}
                    className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    View &amp; Apply
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => unsaveMutation.mutate(item.opportunity.id)}
                  >
                    Remove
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

