'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { EMPLOYER_NAV } from '@/components/layout/nav-configs';
import { Button, Card, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface OpportunityEditData {
  id: string;
  title: string;
  description: string;
  location: string;
  duration: string;
  schedule: string;
  deliverablesSummary: string;
}

export default function EditOpportunityPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState('');
  const [schedule, setSchedule] = useState('');
  const [deliverablesSummary, setDeliverablesSummary] = useState('');

  const query = useQuery<OpportunityEditData>({
    queryKey: ['opportunity', params.id],
    queryFn: () => apiFetch<OpportunityEditData>(`/opportunities/${params.id}`),
  });

  useEffect(() => {
    if (query.data) {
      setTitle(query.data.title);
      setDescription(query.data.description);
      setLocation(query.data.location);
      setDuration(query.data.duration);
      setSchedule(query.data.schedule);
      setDeliverablesSummary(query.data.deliverablesSummary);
    }
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch(`/opportunities/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          description,
          location,
          duration,
          schedule,
          deliverablesSummary,
        }),
      }),
    onSuccess: () => router.push('/employer/opportunities'),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.EMPLOYER]}
      title="Employer Workspace"
      navItems={EMPLOYER_NAV}
    >
      <Card className="p-6">
        <h1 className="text-2xl font-bold text-navy-900">Edit Opportunity</h1>
        {query.isLoading ? (
          <div className="mt-4">
            <LoadingState />
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
            className="mt-5 grid gap-4 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label htmlFor="edit-title" className="block text-sm font-medium text-navy-900">
                Title
              </label>
              <input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-loc" className="block text-sm font-medium text-navy-900">
                Location
              </label>
              <input
                id="edit-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-dur" className="block text-sm font-medium text-navy-900">
                Duration
              </label>
              <input
                id="edit-dur"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-desc" className="block text-sm font-medium text-navy-900">
                Description
              </label>
              <textarea
                id="edit-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={mutation.isPending}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Card>
    </DashboardShell>
  );
}

