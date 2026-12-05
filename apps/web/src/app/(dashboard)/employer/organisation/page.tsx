'use client';

import {
  OrganisationMemberRole,
  UserRole,
  VerificationTargetType,
} from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Button, Card, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { ApiError, apiFetch } from '@/lib/api-client';

interface OrgItem {
  memberRole: string;
  organisation: {
    id: string;
    name: string;
    type: string;
    registrationNumber: string | null;
    location: string;
    website: string | null;
    description: string;
    verificationStatus: string;
    members: Array<{
      id: string;
      memberRole: string;
      user: { id: string; fullName: string; email: string };
    }>;
  };
}

export default function EmployerOrganisationPage() {
  const queryClient = useQueryClient();
  const query = useQuery<{ data: OrgItem[] }>({
    queryKey: ['organisations', 'mine'],
    queryFn: () => apiFetch<{ data: OrgItem[] }>('/organisations/mine'),
  });

  const org = query.data?.data[0]?.organisation;
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [regNo, setRegNo] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (org) {
      setName(org.name);
      setLocation(org.location);
      setRegNo(org.registrationNumber ?? '');
      setWebsite(org.website ?? '');
      setDescription(org.description);
    }
  }, [org]);

  const updateMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organisations/${org!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          location,
          registrationNumber: regNo || null,
          website: website || null,
          description,
        }),
      }),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback('Organisation profile updated.');
      queryClient.invalidateQueries({ queryKey: ['organisations', 'mine'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Update failed'),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organisations/${org!.id}/members`, {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          memberRole: OrganisationMemberRole.MANAGER,
        }),
      }),
    onSuccess: () => {
      setInviteEmail('');
      setErrorMsg(null);
      setFeedback('Member added to organisation.');
      queryClient.invalidateQueries({ queryKey: ['organisations', 'mine'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Could not invite member'),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      apiFetch('/verification', {
        method: 'POST',
        body: JSON.stringify({
          targetType: VerificationTargetType.ORGANISATION,
          targetId: org!.id,
          evidenceSummary,
        }),
      }),
    onSuccess: () => {
      setEvidenceSummary('');
      setErrorMsg(null);
      setFeedback('Organisation verification dossier submitted for admin review.');
      queryClient.invalidateQueries({ queryKey: ['organisations', 'mine'] });
    },
    onError: (e) => setErrorMsg(e instanceof ApiError ? e.message : 'Submission failed'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Organisation Profile &amp; Verification</h1>

        {feedback ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {feedback}
          </div>
        ) : null}
        {errorMsg ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : null}

        {query.isLoading ? (
          <LoadingState />
        ) : query.isError || !org ? (
          <ErrorState message="Organisation record could not be loaded." />
        ) : (
          <>
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-900">Organisation Details</h2>
                <StatusBadge status={org.verificationStatus} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMutation.mutate();
                }}
                className="mt-4 grid gap-4 sm:grid-cols-2"
              >
                <div>
                  <label htmlFor="org-name" className="block text-sm font-medium text-navy-900">
                    Organisation Name
                  </label>
                  <input
                    id="org-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="org-location" className="block text-sm font-medium text-navy-900">
                    Location
                  </label>
                  <input
                    id="org-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="org-reg" className="block text-sm font-medium text-navy-900">
                    Registration Reference
                  </label>
                  <input
                    id="org-reg"
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="org-web" className="block text-sm font-medium text-navy-900">
                    Website
                  </label>
                  <input
                    id="org-web"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="org-desc" className="block text-sm font-medium text-navy-900">
                    Description
                  </label>
                  <textarea
                    id="org-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <Button type="submit" disabled={updateMutation.isPending}>
                    Save Organisation
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Organisation Members</h2>
              <ul className="mt-3 space-y-2">
                {org.members.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-surface-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-navy-900">{m.user.fullName}</p>
                      <p className="text-xs text-slate-600">{m.user.email}</p>
                    </div>
                    <StatusBadge status={m.memberRole} />
                  </li>
                ))}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  inviteMutation.mutate();
                }}
                className="mt-4 flex flex-wrap gap-3"
              >
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Existing user email to add..."
                  required
                  className="min-w-64 flex-1 rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <Button type="submit" size="sm" disabled={inviteMutation.isPending}>
                  Add Member
                </Button>
              </form>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-ocean-600" />
                <h2 className="text-base font-semibold text-navy-900">
                  Submit Organisation Verification Evidence
                </h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyMutation.mutate();
                }}
                className="mt-3 space-y-3"
              >
                <textarea
                  value={evidenceSummary}
                  onChange={(e) => setEvidenceSummary(e.target.value)}
                  placeholder="Describe business registration, port permit, or safety documentation reference (min 10 chars)..."
                  required
                  minLength={10}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <Button type="submit" variant="outline" disabled={verifyMutation.isPending}>
                  Submit Verification Dossier
                </Button>
              </form>
            </Card>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

