'use client';

import { AVAILABILITY_STATUS_OPTIONS } from '@/lib/options';
import { MARITIME_DISCLAIMER, PaginatedResponse } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Search, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface SkillRef {
  id: string;
  name: string;
  slug: string;
  category: string;
}

interface PublicProfile {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  location: string;
  yearsExperience: number;
  cadetsLevel: string | null;
  verificationStatus: string;
  user: { id: string; fullName: string };
  availability: { status: string; preferredWorkMode: string } | null;
  skills: Array<{ skill: SkillRef; proficiency: string }>;
}

export default function BrowseTalentPage() {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [skill, setSkill] = useState('');
  const [availability, setAvailability] = useState('');
  const [page, setPage] = useState(1);

  const skillsQuery = useQuery<{ data: SkillRef[] }>({
    queryKey: ['skills'],
    queryFn: () => apiFetch<{ data: SkillRef[] }>('/skills'),
  });

  const profilesQuery = useQuery<PaginatedResponse<PublicProfile>>({
    queryKey: ['profiles', search, location, skill, availability, page],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (location) qs.set('location', location);
      if (skill) qs.set('skill', skill);
      if (availability) qs.set('availability', availability);
      qs.set('page', String(page));
      qs.set('limit', '9');
      return apiFetch<PaginatedResponse<PublicProfile>>(`/profiles?${qs.toString()}`);
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Browse Maritime Talent</h1>
            <p className="mt-1 text-sm text-slate-600">
              Discover marine engineers, technicians, cadets, operations coordinators, and
              documentation specialists.
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {MARITIME_DISCLAIMER}
        </p>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <label htmlFor="talent-search" className="sr-only">
                Search talent
              </label>
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="talent-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, role, bio..."
                className="w-full rounded-lg border border-surface-border py-2 pl-9 pr-3 text-sm focus:border-ocean-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="talent-location" className="sr-only">
                Location
              </label>
              <input
                id="talent-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
                placeholder="Location (e.g. Mombasa)"
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="talent-skill" className="sr-only">
                Skill
              </label>
              <select
                id="talent-skill"
                value={skill}
                onChange={(e) => {
                  setSkill(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              >
                <option value="">All Skills</option>
                {(skillsQuery.data?.data ?? []).map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="talent-availability" className="sr-only">
                Availability
              </label>
              <select
                id="talent-availability"
                value={availability}
                onChange={(e) => {
                  setAvailability(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              >
                <option value="">Any Availability</option>
                {AVAILABILITY_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        <div className="mt-6">
          {profilesQuery.isLoading ? (
            <LoadingState label="Loading maritime talent directory..." />
          ) : profilesQuery.isError ? (
            <ErrorState
              message="Failed to load talent directory."
              onRetry={() => profilesQuery.refetch()}
            />
          ) : (profilesQuery.data?.data.length ?? 0) === 0 ? (
            <EmptyState
              title="No matching profiles found"
              description="Try adjusting your keyword, location, skill, or availability filters."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setLocation('');
                    setSkill('');
                    setAvailability('');
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {profilesQuery.data?.data.map((p) => (
                  <Card key={p.id} className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-semibold text-navy-900">
                            {p.user.fullName}
                          </h2>
                          <p className="text-xs font-medium text-ocean-600">{p.headline}</p>
                        </div>
                        {p.verificationStatus === 'VERIFIED' ? (
                          <span
                            title="Submitted qualification documentation reviewed"
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Verified Docs
                          </span>
                        ) : (
                          <StatusBadge status={p.verificationStatus} />
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {p.location}
                        </span>
                        <span>{p.yearsExperience} yrs exp</span>
                      </div>

                      <p className="mt-3 line-clamp-3 text-sm text-slate-600">{p.bio}</p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {p.skills.slice(0, 4).map((us) => (
                          <span
                            key={us.skill.id}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                          >
                            {us.skill.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3">
                      <StatusBadge status={p.availability?.status ?? 'AVAILABLE'} />
                      <Link
                        href={`/talent/${p.userId}`}
                        className="text-sm font-medium text-ocean-600 hover:underline"
                      >
                        View Profile
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>

              {profilesQuery.data && profilesQuery.data.meta.totalPages > 1 ? (
                <div className="mt-6 flex items-center justify-between">
                  <p className="text-xs text-slate-600">
                    Page {profilesQuery.data.meta.page} of {profilesQuery.data.meta.totalPages} (
                    {profilesQuery.data.meta.total} profiles)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= profilesQuery.data.meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </PublicShell>
  );
}

