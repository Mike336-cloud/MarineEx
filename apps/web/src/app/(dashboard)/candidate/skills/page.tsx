'use client';

import { ProficiencyLevel, UserRole, VerificationTargetType } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Button, Card, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface SkillOption {
  id: string;
  name: string;
  category: string;
}

interface ProfileSkillsView {
  skills: Array<{ id: string; skillId: string; proficiency: string; yearsUsed: number; skill: SkillOption }>;
  qualifications: Array<{
    id: string;
    title: string;
    institution: string;
    level: string;
    obtainedYear: number;
    verificationStatus: string;
    evidenceUrl: string | null;
  }>;
  certificates: Array<{
    id: string;
    name: string;
    issuingBody: string;
    issuedAt: string;
    verificationStatus: string;
  }>;
}

export default function CandidateSkillsPage() {
  const queryClient = useQueryClient();
  const [skillId, setSkillId] = useState('');
  const [proficiency, setProficiency] = useState<ProficiencyLevel>(ProficiencyLevel.INTERMEDIATE);
  const [yearsUsed, setYearsUsed] = useState(1);

  const [qualTitle, setQualTitle] = useState('');
  const [qualInst, setQualInst] = useState('');
  const [qualLevel, setQualLevel] = useState('Diploma');
  const [qualYear, setQualYear] = useState(2024);
  const [qualEvidence, setQualEvidence] = useState('');

  const [certName, setCertName] = useState('');
  const [certBody, setCertBody] = useState('');
  const [certIssued, setCertIssued] = useState('2025-01-15');
  const [notice, setNotice] = useState<string | null>(null);

  const skillsCatalog = useQuery<{ data: SkillOption[] }>({
    queryKey: ['skills'],
    queryFn: () => apiFetch<{ data: SkillOption[] }>('/skills'),
  });

  const profileQuery = useQuery<ProfileSkillsView>({
    queryKey: ['candidate', 'profile'],
    queryFn: () => apiFetch<ProfileSkillsView>('/profiles/me'),
  });

  const addSkillMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me/skills', {
        method: 'POST',
        body: JSON.stringify({ skillId, proficiency, yearsUsed: Number(yearsUsed) }),
      }),
    onSuccess: () => {
      setSkillId('');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const removeSkillMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/profiles/me/skills/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] }),
  });

  const addQualMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me/qualifications', {
        method: 'POST',
        body: JSON.stringify({
          title: qualTitle,
          institution: qualInst,
          level: qualLevel,
          obtainedYear: Number(qualYear),
          evidenceUrl: qualEvidence || null,
        }),
      }),
    onSuccess: () => {
      setQualTitle('');
      setQualInst('');
      setQualEvidence('');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const submitVerificationMutation = useMutation({
    mutationFn: (payload: { targetType: VerificationTargetType; targetId: string; summary: string }) =>
      apiFetch('/verification', {
        method: 'POST',
        body: JSON.stringify({
          targetType: payload.targetType,
          targetId: payload.targetId,
          evidenceSummary: payload.summary,
        }),
      }),
    onSuccess: () => {
      setNotice('Verification evidence submitted for administrator review.');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const addCertMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me/certificates', {
        method: 'POST',
        body: JSON.stringify({
          name: certName,
          issuingBody: certBody,
          issuedAt: certIssued,
        }),
      }),
    onSuccess: () => {
      setCertName('');
      setCertBody('');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Skills, Qualifications &amp; Verification</h1>

        {notice ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {notice}
          </div>
        ) : null}

        {profileQuery.isLoading ? (
          <LoadingState />
        ) : (
          <>
            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Maritime Skills</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {profileQuery.data?.skills.map((us) => (
                  <span
                    key={us.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-surface-border bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <strong>{us.skill.name}</strong> ({us.proficiency})
                    <button
                      type="button"
                      aria-label={`Remove ${us.skill.name}`}
                      onClick={() => removeSkillMutation.mutate(us.skillId)}
                      className="text-red-700 hover:text-red-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (skillId) addSkillMutation.mutate();
                }}
                className="mt-4 flex flex-wrap gap-3"
              >
                <select
                  value={skillId}
                  onChange={(e) => setSkillId(e.target.value)}
                  required
                  className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select skill...</option>
                  {(skillsCatalog.data?.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </select>
                <select
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value as ProficiencyLevel)}
                  className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                >
                  <option value={ProficiencyLevel.BEGINNER}>Beginner</option>
                  <option value={ProficiencyLevel.INTERMEDIATE}>Intermediate</option>
                  <option value={ProficiencyLevel.ADVANCED}>Advanced</option>
                  <option value={ProficiencyLevel.EXPERT}>Expert</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={yearsUsed}
                  onChange={(e) => setYearsUsed(Number(e.target.value))}
                  className="w-24 rounded-lg border border-surface-border px-3 py-2 text-sm"
                  aria-label="Years used"
                />
                <Button type="submit" size="sm" disabled={addSkillMutation.isPending}>
                  Add Skill
                </Button>
              </form>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Qualifications</h2>
              <div className="mt-4 space-y-3">
                {profileQuery.data?.qualifications.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-surface-border p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-navy-900">{q.title}</p>
                        <StatusBadge status={q.verificationStatus} />
                      </div>
                      <p className="text-xs text-slate-600">
                        {q.institution} · {q.level} ({q.obtainedYear})
                      </p>
                    </div>
                    {q.verificationStatus !== 'VERIFIED' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          submitVerificationMutation.mutate({
                            targetType: VerificationTargetType.QUALIFICATION,
                            targetId: q.id,
                            summary: `Verification evidence submitted for ${q.title} (${q.institution}).`,
                          })
                        }
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Submit for Verification
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addQualMutation.mutate();
                }}
                className="mt-5 grid gap-3 border-t border-surface-border pt-4 sm:grid-cols-2"
              >
                <input
                  value={qualTitle}
                  onChange={(e) => setQualTitle(e.target.value)}
                  placeholder="Qualification title"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={qualInst}
                  onChange={(e) => setQualInst(e.target.value)}
                  placeholder="Issuing institution"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={qualLevel}
                  onChange={(e) => setQualLevel(e.target.value)}
                  placeholder="Level (Diploma, BSc...)"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={qualYear}
                  onChange={(e) => setQualYear(Number(e.target.value))}
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={qualEvidence}
                  onChange={(e) => setQualEvidence(e.target.value)}
                  placeholder="Evidence link (optional)"
                  className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <div>
                  <Button type="submit" size="sm" disabled={addQualMutation.isPending}>
                    Add Qualification
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Certificates</h2>
              <div className="mt-3 space-y-2">
                {profileQuery.data?.certificates.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-surface-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-navy-900">{c.name}</p>
                      <p className="text-xs text-slate-600">{c.issuingBody}</p>
                    </div>
                    <StatusBadge status={c.verificationStatus} />
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addCertMutation.mutate();
                }}
                className="mt-4 flex flex-wrap gap-3 border-t border-surface-border pt-4"
              >
                <input
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  placeholder="Certificate name"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={certBody}
                  onChange={(e) => setCertBody(e.target.value)}
                  placeholder="Issuing body"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={certIssued}
                  onChange={(e) => setCertIssued(e.target.value)}
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <Button type="submit" size="sm" disabled={addCertMutation.isPending}>
                  Add Certificate
                </Button>
              </form>
            </Card>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

