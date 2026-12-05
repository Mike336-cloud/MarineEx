'use client';

import {
  AvailabilityStatus,
  MARITIME_DISCLAIMER,
  UserRole,
  WorkMode,
} from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Button, Card, ErrorState, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface ProfileFull {
  headline: string;
  bio: string;
  location: string;
  phone: string | null;
  yearsExperience: number;
  cadetsLevel: string | null;
  isPublic: boolean;
  seafarerNoticeAccepted: boolean;
  availability: {
    status: AvailabilityStatus;
    preferredWorkMode: WorkMode;
    hoursPerWeek: number | null;
  } | null;
  experienceRecords: Array<{
    id: string;
    title: string;
    organisationName: string;
    vesselOrFacilityType: string | null;
    startDate: string;
    description: string;
  }>;
}

export default function CandidateProfilePage() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery<ProfileFull>({
    queryKey: ['candidate', 'profile'],
    queryFn: () => apiFetch<ProfileFull>('/profiles/me'),
  });

  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [yearsExperience, setYearsExperience] = useState(0);
  const [cadetsLevel, setCadetsLevel] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    AvailabilityStatus.AVAILABLE,
  );
  const [preferredWorkMode, setPreferredWorkMode] = useState<WorkMode>(WorkMode.ONSITE);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [expTitle, setExpTitle] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expFacility, setExpFacility] = useState('');
  const [expStart, setExpStart] = useState('2024-01-01');
  const [expDesc, setExpDesc] = useState('');

  useEffect(() => {
    if (profileQuery.data) {
      setHeadline(profileQuery.data.headline);
      setBio(profileQuery.data.bio);
      setLocation(profileQuery.data.location);
      setPhone(profileQuery.data.phone ?? '');
      setYearsExperience(profileQuery.data.yearsExperience);
      setCadetsLevel(profileQuery.data.cadetsLevel ?? '');
      setIsPublic(profileQuery.data.isPublic);
      if (profileQuery.data.availability) {
        setAvailabilityStatus(profileQuery.data.availability.status);
        setPreferredWorkMode(profileQuery.data.availability.preferredWorkMode);
      }
    }
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify({
          headline,
          bio,
          location,
          phone: phone || null,
          yearsExperience: Number(yearsExperience),
          cadetsLevel: cadetsLevel || null,
          isPublic,
          seafarerNoticeAccepted: true,
          availabilityStatus,
          preferredWorkMode,
        }),
      }),
    onSuccess: () => {
      setFeedback('Profile saved successfully.');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const addExpMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me/experience', {
        method: 'POST',
        body: JSON.stringify({
          title: expTitle,
          organisationName: expOrg,
          vesselOrFacilityType: expFacility || null,
          startDate: expStart,
          isCurrent: false,
          description: expDesc,
        }),
      }),
    onSuccess: () => {
      setExpTitle('');
      setExpOrg('');
      setExpFacility('');
      setExpDesc('');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const deleteExpMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/profiles/me/experience/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] }),
  });

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    saveMutation.mutate();
  };

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">My Profile &amp; Experience</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {MARITIME_DISCLAIMER}
        </p>

        {profileQuery.isLoading ? (
          <LoadingState />
        ) : profileQuery.isError ? (
          <ErrorState message="Could not load profile." onRetry={() => profileQuery.refetch()} />
        ) : (
          <>
            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Core Profile Details</h2>
              {feedback ? (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  {feedback}
                </div>
              ) : null}
              <form onSubmit={handleProfileSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="headline" className="block text-sm font-medium text-navy-900">
                    Professional Headline
                  </label>
                  <input
                    id="headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="bio" className="block text-sm font-medium text-navy-900">
                    Summary / Bio
                  </label>
                  <textarea
                    id="bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-navy-900">
                    Location
                  </label>
                  <input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-navy-900">
                    Contact Phone (Private to authorized employers)
                  </label>
                  <input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="yearsExp" className="block text-sm font-medium text-navy-900">
                    Years Experience
                  </label>
                  <input
                    id="yearsExp"
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cadetsLevel" className="block text-sm font-medium text-navy-900">
                    Career Level / Role Category
                  </label>
                  <input
                    id="cadetsLevel"
                    value={cadetsLevel}
                    onChange={(e) => setCadetsLevel(e.target.value)}
                    placeholder="e.g. Graduate Engineer, Deck Cadet"
                    className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="availStatus" className="block text-sm font-medium text-navy-900">
                    Availability
                  </label>
                  <select
                    id="availStatus"
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                    className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                  >
                    <option value={AvailabilityStatus.AVAILABLE}>Available</option>
                    <option value={AvailabilityStatus.LIMITED}>Limited</option>
                    <option value={AvailabilityStatus.UNAVAILABLE}>Unavailable</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="workMode" className="block text-sm font-medium text-navy-900">
                    Preferred Work Mode
                  </label>
                  <select
                    id="workMode"
                    value={preferredWorkMode}
                    onChange={(e) => setPreferredWorkMode(e.target.value as WorkMode)}
                    className="mt-1 w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                  >
                    <option value={WorkMode.ONSITE}>Onsite</option>
                    <option value={WorkMode.PORT_BASED}>Port Based</option>
                    <option value={WorkMode.VESSEL_BASED}>Vessel Based</option>
                    <option value={WorkMode.HYBRID}>Hybrid</option>
                    <option value={WorkMode.REMOTE}>Remote</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="isPublic"
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  <label htmlFor="isPublic" className="text-sm text-slate-700">
                    List my profile in the public Talent Directory
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-navy-900">Experience History</h2>
              <div className="mt-4 space-y-3">
                {profileQuery.data?.experienceRecords.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-start justify-between gap-4 rounded-lg border border-surface-border p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{exp.title}</p>
                      <p className="text-xs text-ocean-600">
                        {exp.organisationName}
                        {exp.vesselOrFacilityType ? ` · ${exp.vesselOrFacilityType}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{exp.description}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete experience"
                      onClick={() => deleteExpMutation.mutate(exp.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addExpMutation.mutate();
                }}
                className="mt-6 grid gap-3 border-t border-surface-border pt-4 sm:grid-cols-2"
              >
                <input
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Role title"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={expOrg}
                  onChange={(e) => setExpOrg(e.target.value)}
                  placeholder="Organisation / Vessel"
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  value={expFacility}
                  onChange={(e) => setExpFacility(e.target.value)}
                  placeholder="Facility / Vessel type (optional)"
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={expStart}
                  onChange={(e) => setExpStart(e.target.value)}
                  required
                  className="rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <textarea
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Describe supervised duties and responsibilities (min 10 chars)..."
                  required
                  minLength={10}
                  className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
                />
                <div>
                  <Button type="submit" size="sm" disabled={addExpMutation.isPending}>
                    Add Experience Record
                  </Button>
                </div>
              </form>
            </Card>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

