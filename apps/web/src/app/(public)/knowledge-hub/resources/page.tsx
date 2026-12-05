'use client';

import { MachineryResourceType } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import {
  MachineryCategorySummary,
  MachineryManufacturerSummary,
  MachineryResourceItem,
} from '@/features/knowledge-hub/types';
import { apiFetch } from '@/lib/api-client';

const RESOURCE_TYPES = Object.values(MachineryResourceType);

export default function KnowledgeHubResourcesPage() {
  const [categoryId, setCategoryId] = useState('');
  const [manufacturerId, setManufacturerId] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [officialOnly, setOfficialOnly] = useState(false);

  const categoriesQuery = useQuery<{ data: MachineryCategorySummary[] }>({
    queryKey: ['machinery-categories'],
    queryFn: () => apiFetch('/machinery/categories'),
  });

  const manufacturersQuery = useQuery<{ data: MachineryManufacturerSummary[] }>({
    queryKey: ['machinery-manufacturers'],
    queryFn: () => apiFetch('/machinery/manufacturers'),
  });

  const resourcesQuery = useQuery<{ data: MachineryResourceItem[] }>({
    queryKey: ['machinery-resources', categoryId, manufacturerId, resourceType, officialOnly],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (categoryId) qs.set('categoryId', categoryId);
      if (manufacturerId) qs.set('manufacturerId', manufacturerId);
      if (resourceType) qs.set('resourceType', resourceType);
      if (officialOnly) qs.set('officialOnly', 'true');
      return apiFetch(`/machinery/resources?${qs.toString()}`);
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/knowledge-hub"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ocean-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Machinery Knowledge Hub
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-navy-900">Technical Resources Library</h1>
            <p className="mt-1 text-sm text-slate-600">
              Verified public IMO conventions, classification guidance, technical handbooks, and OEM
              links reviewed before publication.
            </p>
          </div>

          <Link
            href="/knowledge-hub/contribute"
            className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
          >
            Submit Resource for Verification
          </Link>
        </div>

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Filter resources by category"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              {(categoriesQuery.data?.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}: {c.name}
                </option>
              ))}
            </select>

            <select
              value={manufacturerId}
              onChange={(e) => setManufacturerId(e.target.value)}
              aria-label="Filter resources by manufacturer"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Manufacturers</option>
              {(manufacturersQuery.data?.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              aria-label="Filter resources by document type"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Document Types</option>
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-surface-border px-3 py-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={officialOnly}
                  onChange={(e) => setOfficialOnly(e.target.checked)}
                />
                Official OEM Only
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCategoryId('');
                  setManufacturerId('');
                  setResourceType('');
                  setOfficialOnly(false);
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </Card>

        {resourcesQuery.isLoading ? (
          <LoadingState label="Loading verified technical resources..." />
        ) : resourcesQuery.isError ? (
          <ErrorState message="Could not load technical resources." />
        ) : (resourcesQuery.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No verified resources match these filters"
            description="Adjust your filters or submit a verifiable technical publication for admin review."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {resourcesQuery.data?.data.map((r) => (
              <Card key={r.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-700">
                    <FileText className="h-3.5 w-3.5" />
                    {r.resourceType.replace(/_/g, ' ')}
                  </span>
                  <StatusBadge status={r.verificationStatus} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-navy-900">{r.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Publisher: <strong>{r.publisher}</strong>
                    {r.publicationDate ? ` · ${r.publicationDate}` : ''}
                    {' · '}
                    {r.sourceAuthority.replace(/_/g, ' ')}
                    {r.isOfficialManufacturer ? ' · Official OEM Source' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3 text-xs">
                  {r.machinery ? (
                    <Link
                      href={`/knowledge-hub/${r.machinery.slug}`}
                      className="font-medium text-navy-900 hover:text-ocean-700"
                    >
                      Machinery: {r.machinery.name}
                    </Link>
                  ) : (
                    <span className="text-slate-500">Cross-machinery reference</span>
                  )}
                  <a
                    href={r.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-ocean-700 hover:underline"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Open Verified Source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
