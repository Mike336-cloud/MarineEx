'use client';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, ShieldAlert, Wrench } from 'lucide-react';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/site-shell';
import { Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface TechRequestSummary {
  id: string;
  title: string;
  description: string;
  equipmentType: string;
  urgency: string;
  location: string;
  status: string;
  sensitivityLevel: string;
  category: { name: string };
  organisation: { name: string };
}

interface ProviderOrg {
  id: string;
  name: string;
  location: string;
  description: string;
  verificationStatus: string;
}

interface KnowledgeItem {
  id: string;
  title: string;
  problemSummary: string;
  approvedResolutionSummary: string;
  reviewStatus: string;
  category: { name: string };
  sourceOrg: { name: string };
}

export default function TechnicalServicesPublicPage() {
  const reqQuery = useQuery<{ data: TechRequestSummary[] }>({
    queryKey: ['technical-services', 'requests'],
    queryFn: () => apiFetch<{ data: TechRequestSummary[] }>('/technical-services/requests'),
  });

  const providersQuery = useQuery<{ data: ProviderOrg[] }>({
    queryKey: ['technical-services', 'providers'],
    queryFn: () => apiFetch<{ data: ProviderOrg[] }>('/technical-services/providers'),
  });

  const knowledgeQuery = useQuery<{ data: KnowledgeItem[] }>({
    queryKey: ['technical-services', 'knowledge'],
    queryFn: () => apiFetch<{ data: KnowledgeItem[] }>('/technical-services/knowledge'),
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Technical Services &amp; Skills Continuity
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Coordinate authorised maritime technical support requests, vendor assignments, and
            human-reviewed continuity records.
          </p>
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Safety boundary: The platform never generates or auto-approves safety-critical repair
              instructions. All technical resolutions and continuity records require explicit review
              and confirmation by authorised personnel.
            </span>
          </p>
        </div>

        <section>
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-ocean-600" />
            <h2 className="text-lg font-semibold text-navy-900">Technical Service Requests</h2>
          </div>

          <div className="mt-4">
            {reqQuery.isLoading ? (
              <LoadingState />
            ) : reqQuery.isError ? (
              <ErrorState message="Could not load technical service requests." />
            ) : (reqQuery.data?.data.length ?? 0) === 0 ? (
              <EmptyState
                title="No public service requests"
                description="Organisations can create new technical service requests from their Employer dashboard."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reqQuery.data?.data.map((req) => (
                  <Card key={req.id} className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={req.urgency} />
                        <StatusBadge status={req.status} />
                      </div>
                      <h3 className="mt-2.5 text-base font-semibold text-navy-900">
                        <Link
                          href={`/technical-services/${req.id}`}
                          className="hover:text-ocean-600"
                        >
                          {req.title}
                        </Link>
                      </h3>
                      <p className="text-xs font-medium text-ocean-600">{req.category.name}</p>
                      <p className="mt-2 line-clamp-3 text-sm text-slate-600">{req.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3 text-xs text-slate-600">
                      <span>{req.location}</span>
                      <Link
                        href={`/technical-services/${req.id}`}
                        className="font-medium text-ocean-600 hover:underline"
                      >
                        Open Case →
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy-900">
            Authorised Technical Service Providers
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(providersQuery.data?.data ?? []).map((p) => (
              <Card key={p.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-navy-900">{p.name}</h3>
                  <StatusBadge status={p.verificationStatus} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{p.location}</p>
                <p className="mt-2 text-sm text-slate-600">{p.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-ocean-600" />
            <h2 className="text-lg font-semibold text-navy-900">
              Reviewed Skills Continuity Knowledge Records
            </h2>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {(knowledgeQuery.data?.data ?? []).map((kr) => (
              <Card key={kr.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ocean-600">{kr.category.name}</span>
                  <StatusBadge status={kr.reviewStatus} />
                </div>
                <h3 className="mt-1 font-semibold text-navy-900">{kr.title}</h3>
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Problem Context:</strong> {kr.problemSummary}
                </p>
                <p className="mt-1.5 text-xs text-slate-700">
                  <strong>Approved Resolution:</strong> {kr.approvedResolutionSummary}
                </p>
                <p className="mt-2 text-[11px] text-slate-500">Source: {kr.sourceOrg.name}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

