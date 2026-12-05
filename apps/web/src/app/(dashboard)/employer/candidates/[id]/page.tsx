'use client';

import { UserRole } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface CandidateProfileView {
  headline: string;
  bio: string;
  location: string;
  phone: string | null;
  yearsExperience: number;
  verificationStatus: string;
  user: { id: string; fullName: string; email?: string };
  skills: Array<{ id: string; proficiency: string; skill: { name: string } }>;
  qualifications: Array<{ id: string; title: string; institution: string; obtainedYear: number; verificationStatus: string }>;
  experienceRecords: Array<{ id: string; title: string; organisationName: string; description: string }>;
}

export default function EmployerCandidateViewPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery<CandidateProfileView>({
    queryKey: ['profile', params.id],
    queryFn: () => apiFetch<CandidateProfileView>(`/profiles/${params.id}`),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <Link href="/employer/applications" className="text-xs text-ocean-600 hover:underline">
          ← Back to Applications
        </Link>

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError || !query.data ? (
          <ErrorState message="Candidate profile could not be loaded." />
        ) : (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-navy-900">{query.data.user.fullName}</h1>
                <p className="text-sm font-medium text-ocean-600">{query.data.headline}</p>
                <p className="text-xs text-slate-600">
                  {query.data.location} · {query.data.yearsExperience} years experience
                </p>
              </div>
              <StatusBadge status={query.data.verificationStatus} />
            </div>

            {query.data.user.email ? (
              <div className="rounded-lg border border-surface-border bg-slate-50 p-3 text-xs">
                Contact: <strong>{query.data.user.email}</strong>
                {query.data.phone ? ` · ${query.data.phone}` : ''}
              </div>
            ) : null}

            <p className="text-sm text-slate-700">{query.data.bio}</p>

            <div>
              <h2 className="text-sm font-semibold text-navy-900">Skills</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {query.data.skills.map((s) => (
                  <span key={s.id} className="rounded bg-slate-100 px-2.5 py-1 text-xs">
                    {s.skill.name} ({s.proficiency})
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-navy-900">Qualifications</h2>
              <ul className="mt-2 space-y-2">
                {query.data.qualifications.map((q) => (
                  <li key={q.id} className="flex items-center justify-between rounded border border-surface-border p-2.5 text-xs">
                    <span>
                      <strong>{q.title}</strong> — {q.institution} ({q.obtainedYear})
                    </span>
                    <StatusBadge status={q.verificationStatus} />
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}

