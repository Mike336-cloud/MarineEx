'use client';

import { MARITIME_DISCLAIMER } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, Award, FolderKanban, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PublicShell } from '@/components/layout/site-shell';
import { Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface ProfileDetail {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  location: string;
  phone: string | null;
  yearsExperience: number;
  cadetsLevel: string | null;
  verificationStatus: string;
  user: { id: string; fullName: string; email?: string };
  availability: { status: string; preferredWorkMode: string; hoursPerWeek: number | null; notes: string | null } | null;
  skills: Array<{ id: string; proficiency: string; yearsUsed: number; skill: { id: string; name: string; category: string } }>;
  qualifications: Array<{ id: string; title: string; institution: string; level: string; obtainedYear: number; verificationStatus: string }>;
  certificates: Array<{ id: string; name: string; issuingBody: string; issuedAt: string; verificationStatus: string }>;
  experienceRecords: Array<{ id: string; title: string; organisationName: string; vesselOrFacilityType: string | null; startDate: string; endDate: string | null; isCurrent: boolean; description: string }>;
  portfolioItems: Array<{ id: string; title: string; summary: string; category: string; projectUrl: string | null }>;
}

export default function TalentDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery<ProfileDetail>({
    queryKey: ['profile', params.id],
    queryFn: () => apiFetch<ProfileDetail>(`/profiles/${params.id}`),
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href="/talent"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ocean-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Talent Directory
        </Link>

        {query.isLoading ? (
          <div className="mt-6">
            <LoadingState label="Loading candidate profile..." />
          </div>
        ) : query.isError || !query.data ? (
          <div className="mt-6">
            <ErrorState message="Profile could not be loaded." onRetry={() => query.refetch()} />
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <Card className="p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold text-navy-900">
                      {query.data.user.fullName}
                    </h1>
                    <StatusBadge status={query.data.verificationStatus} />
                  </div>
                  <p className="mt-1 text-base font-medium text-ocean-600">
                    {query.data.headline}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {query.data.location}
                    </span>
                    <span>{query.data.yearsExperience} years experience</span>
                    {query.data.cadetsLevel ? <span>Level: {query.data.cadetsLevel}</span> : null}
                  </div>
                </div>
                <StatusBadge status={query.data.availability?.status ?? 'AVAILABLE'} />
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">{query.data.bio}</p>

              {query.data.user.email ? (
                <div className="mt-4 rounded-lg border border-surface-border bg-slate-50 p-3 text-xs text-slate-700">
                  Authorized Contact: <strong>{query.data.user.email}</strong>
                  {query.data.phone ? ` | ${query.data.phone}` : ''}
                </div>
              ) : null}

              <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {MARITIME_DISCLAIMER}
              </p>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Skills &amp; Proficiency</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {query.data.skills.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg border border-surface-border bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-navy-900">{s.skill.name}</span>{' '}
                    <span className="text-slate-600">
                      ({s.proficiency} · {s.yearsUsed}y)
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-6">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-ocean-600" />
                  <h2 className="text-base font-semibold text-navy-900">Qualifications</h2>
                </div>
                <ul className="mt-4 space-y-3">
                  {query.data.qualifications.map((q) => (
                    <li
                      key={q.id}
                      className="rounded-lg border border-surface-border p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-navy-900">{q.title}</p>
                        <StatusBadge status={q.verificationStatus} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {q.institution} · {q.level} ({q.obtainedYear})
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-ocean-600" />
                  <h2 className="text-base font-semibold text-navy-900">Experience</h2>
                </div>
                <ul className="mt-4 space-y-3">
                  {query.data.experienceRecords.map((exp) => (
                    <li
                      key={exp.id}
                      className="rounded-lg border border-surface-border p-3 text-sm"
                    >
                      <p className="font-medium text-navy-900">{exp.title}</p>
                      <p className="text-xs text-ocean-600">
                        {exp.organisationName}
                        {exp.vesselOrFacilityType ? ` · ${exp.vesselOrFacilityType}` : ''}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-600">{exp.description}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {query.data.portfolioItems.length > 0 ? (
              <Card className="p-6">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-ocean-600" />
                  <h2 className="text-base font-semibold text-navy-900">Portfolio &amp; Samples</h2>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {query.data.portfolioItems.map((item) => (
                    <div key={item.id} className="rounded-lg border border-surface-border p-3">
                      <p className="text-sm font-medium text-navy-900">{item.title}</p>
                      <p className="text-xs text-ocean-600">{item.category}</p>
                      <p className="mt-1 text-xs text-slate-600">{item.summary}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        )}
      </div>
    </PublicShell>
  );
}

