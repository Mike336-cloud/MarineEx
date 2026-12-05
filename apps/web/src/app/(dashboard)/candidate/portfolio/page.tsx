'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CANDIDATE_NAV } from '@/components/layout/nav-configs';
import { Button, Card, EmptyState, LoadingState } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface PortfolioView {
  portfolioItems: Array<{
    id: string;
    title: string;
    summary: string;
    category: string;
    projectUrl: string | null;
  }>;
}

export default function CandidatePortfolioPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Technical Continuity');
  const [summary, setSummary] = useState('');
  const [projectUrl, setProjectUrl] = useState('');

  const query = useQuery<PortfolioView>({
    queryKey: ['candidate', 'profile'],
    queryFn: () => apiFetch<PortfolioView>('/profiles/me'),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiFetch('/profiles/me/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          summary,
          projectUrl: projectUrl || null,
        }),
      }),
    onSuccess: () => {
      setTitle('');
      setSummary('');
      setProjectUrl('');
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/profiles/me/portfolio/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] }),
  });

  return (
    <DashboardShell
      allowedRoles={[UserRole.CANDIDATE]}
      title="Candidate Workspace"
      navItems={CANDIDATE_NAV}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Portfolio &amp; Work Samples</h1>

        {query.isLoading ? (
          <LoadingState />
        ) : (query.data?.portfolioItems.length ?? 0) === 0 ? (
          <EmptyState
            title="No portfolio samples yet"
            description="Add technical documentation samples, CAD projects, or inspection log templates."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {query.data?.portfolioItems.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-navy-900">{item.title}</h2>
                      <p className="text-xs font-medium text-ocean-600">{item.category}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(item.id)}
                      aria-label="Delete portfolio item"
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.summary}</p>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Card className="p-6">
          <h2 className="text-base font-semibold text-navy-900">Add Portfolio Item</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project / sample title"
              required
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              required
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summary of work completed (min 10 chars)..."
              required
              minLength={10}
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <input
              value={projectUrl}
              onChange={(e) => setProjectUrl(e.target.value)}
              placeholder="Reference URL (optional)"
              className="sm:col-span-2 rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
            <div>
              <Button type="submit" disabled={addMutation.isPending}>
                Add Portfolio Item
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardShell>
  );
}

