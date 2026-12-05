'use client';

import { UserRole } from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Button, Card } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState('Engineering');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const skillsQuery = useQuery<{ data: Array<{ id: string; name: string; category: string }> }>({
    queryKey: ['skills'],
    queryFn: () => apiFetch('/skills'),
  });

  const catsQuery = useQuery<{ data: Array<{ id: string; name: string; description: string }> }>({
    queryKey: ['categories'],
    queryFn: () => apiFetch('/skills/categories'),
  });

  const addSkillMutation = useMutation({
    mutationFn: () =>
      apiFetch('/admin/skills', {
        method: 'POST',
        body: JSON.stringify({ name: skillName, category: skillCat }),
      }),
    onSuccess: () => {
      setSkillName('');
      queryClient.invalidateQueries({ queryKey: ['skills'] });
    },
  });

  const addCatMutation = useMutation({
    mutationFn: () =>
      apiFetch('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, description: catDesc }),
      }),
    onSuccess: () => {
      setCatName('');
      setCatDesc('');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  return (
    <DashboardShell allowedRoles={[UserRole.ADMIN]} title="Administration" navItems={ADMIN_NAV}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Platform Categories &amp; Skills</h1>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy-900">Technical Service Categories</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {(catsQuery.data?.data ?? []).map((c) => (
              <div key={c.id} className="rounded-lg border border-surface-border p-3 text-xs">
                <p className="font-semibold text-navy-900">{c.name}</p>
                <p className="text-slate-600">{c.description}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCatMutation.mutate();
            }}
            className="flex flex-wrap gap-2 border-t border-surface-border pt-4"
          >
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              required
              className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <input
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Category description (min 10 chars)"
              required
              minLength={10}
              className="flex-1 rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <Button type="submit" size="sm">
              Add Category
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy-900">Marketplace Skills</h2>
          <div className="flex flex-wrap gap-2">
            {(skillsQuery.data?.data ?? []).map((s) => (
              <span key={s.id} className="rounded bg-slate-100 px-2.5 py-1 text-xs">
                {s.name} ({s.category})
              </span>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addSkillMutation.mutate();
            }}
            className="flex flex-wrap gap-2 border-t border-surface-border pt-4"
          >
            <input
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="New skill name"
              required
              className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <input
              value={skillCat}
              onChange={(e) => setSkillCat(e.target.value)}
              placeholder="Category"
              required
              className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
            />
            <Button type="submit" size="sm">
              Add Skill
            </Button>
          </form>
        </Card>
      </div>
    </DashboardShell>
  );
}

