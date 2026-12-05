'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SERVICE_PROVIDER_NAV } from '@/components/layout/nav-configs';
import { Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface TechReq {
  id: string;
  title: string;
  urgency: string;
  status: string;
  location: string;
  equipmentType: string;
  organisation: { name: string };
}

export default function ServiceProviderDashboardPage() {
  const allQuery = useQuery<{ data: TechReq[] }>({
    queryKey: ['technical-services', 'requests'],
    queryFn: () => apiFetch<{ data: TechReq[] }>('/technical-services/requests'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.SERVICE_PROVIDER]}
      title="Service Provider Portal"
      navItems={SERVICE_PROVIDER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Technical Service Requests</h1>
        {allQuery.isLoading ? (
          <LoadingState />
        ) : (
          <div className="space-y-3">
            {(allQuery.data?.data ?? []).map((req) => (
              <Card
                key={req.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <Link
                    href={`/technical-services/${req.id}`}
                    className="font-semibold text-navy-900 hover:text-ocean-600"
                  >
                    {req.title}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {req.organisation.name} · {req.location} · {req.equipmentType}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={req.urgency} />
                  <StatusBadge status={req.status} />
                  <Link
                    href={`/technical-services/${req.id}`}
                    className="rounded-lg bg-ocean-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Respond / Update
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

