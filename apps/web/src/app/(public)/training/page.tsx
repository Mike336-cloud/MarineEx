'use client';

import { PaginatedResponse, TrainingDeliveryMode } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { Calendar, GraduationCap, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface TrainingItem {
  id: string;
  title: string;
  description: string;
  location: string;
  deliveryMode: string;
  startDate: string;
  endDate: string;
  capacity: number;
  feeAmount: string;
  currency: string;
  provider: {
    organisation: { name: string; verificationStatus: string };
  };
}

export default function TrainingBrowsePage() {
  const [search, setSearch] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('');

  const query = useQuery<PaginatedResponse<TrainingItem>>({
    queryKey: ['training', search, deliveryMode],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (deliveryMode) qs.set('deliveryMode', deliveryMode);
      return apiFetch<PaginatedResponse<TrainingItem>>(`/training?${qs.toString()}`);
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Maritime Training Opportunities</h1>
          <p className="mt-1 text-sm text-slate-600">
            Workshops, familiarisation programmes, and technical readiness courses along the Kenyan
            coast.
          </p>
        </div>

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search training courses..."
              aria-label="Search training courses"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <select
              value={deliveryMode}
              onChange={(e) => setDeliveryMode(e.target.value)}
              aria-label="Delivery Mode"
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Delivery Modes</option>
              {Object.values(TrainingDeliveryMode).map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState message="Could not load training opportunities." />
        ) : (query.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            title="No matching training courses"
            description="Adjust your search filter or check back for upcoming sessions."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {query.data?.data.map((t) => (
              <Card key={t.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-ocean-600">
                      <GraduationCap className="h-3.5 w-3.5" />
                      {t.deliveryMode.replace(/_/g, ' ')}
                    </span>
                    <StatusBadge status={t.provider.organisation.verificationStatus} />
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-navy-900">
                    <Link href={`/training/${t.id}`} className="hover:text-ocean-600">
                      {t.title}
                    </Link>
                  </h2>
                  <p className="text-xs text-slate-600">{t.provider.organisation.name}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">{t.description}</p>
                </div>
                <div className="mt-4 border-t border-surface-border pt-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {t.location}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(t.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-semibold text-navy-900 tabular-nums">
                      {Number(t.feeAmount) === 0
                        ? 'Free'
                        : `${t.currency} ${Number(t.feeAmount).toLocaleString()}`}
                    </span>
                    <Link
                      href={`/training/${t.id}`}
                      className="font-medium text-ocean-600 hover:underline"
                    >
                      View Course →
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}

