'use client';

import {
  KnowledgeLearningLevel,
  KnowledgeReviewDecision,
  MachineryKnowledgeStatus,
  MachinerySectionType,
  TechnicalAssistanceStatus,
  UserRole,
} from '@marinex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { ADMIN_NAV } from '@/components/layout/nav-configs';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import {
  MachineryCategorySummary,
  MachineryManufacturerSummary,
  MachineryResourceItem,
  TechnicalAssistanceItem,
  TechnicalLiaisonItem,
} from '@/features/knowledge-hub/types';
import { apiFetch } from '@/lib/api-client';

interface AdminMachineryRow {
  id: string;
  name: string;
  slug: string;
  subcategory: string;
  classification: string;
  status: string;
  missingFieldsNotes?: string | null;
  category: { id: string; code: string; name: string };
  manufacturer?: { id: string; name: string } | null;
  author?: { id: string; fullName: string; email: string } | null;
  reviewer?: { id: string; fullName: string } | null;
  _count: { components: number; sections: number; resources: number };
}

type AdminTab = 'profiles' | 'create' | 'resources' | 'assistance';

export default function AdminKnowledgeHubPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('profiles');
  const [statusFilter, setStatusFilter] = useState('');
  const [banner, setBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Selected machinery for review/editing
  const [selectedId, setSelectedId] = useState('');
  const [reviewNotes, setReviewNotes] = useState('Editorial technical check completed against verified references.');
  const [compName, setCompName] = useState('');
  const [compSubsystem, setCompSubsystem] = useState('');
  const [compPurpose, setCompPurpose] = useState('');
  const [secType, setSecType] = useState<string>(MachinerySectionType.DESCRIPTION);
  const [secLevel, setSecLevel] = useState<string>(KnowledgeLearningLevel.BEGINNER);
  const [secTitle, setSecTitle] = useState('');
  const [secContent, setSecContent] = useState('');

  // Create forms
  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [mfrName, setMfrName] = useState('');
  const [mfrCountry, setMfrCountry] = useState('');
  const [newMachCatId, setNewMachCatId] = useState('');
  const [newMachName, setNewMachName] = useState('');
  const [newMachSubcat, setNewMachSubcat] = useState('');
  const [newMachClass, setNewMachClass] = useState('');
  const [newMachEnv, setNewMachEnv] = useState('');
  const [newMachSummary, setNewMachSummary] = useState('');
  const [bulkJson, setBulkJson] = useState('');

  // Assistance management per-row state
  const [assistanceNotes, setAssistanceNotes] = useState<Record<string, string>>({});
  const [assistanceLiaison, setAssistanceLiaison] = useState<Record<string, string>>({});
  const [assistanceStatus, setAssistanceStatus] = useState<Record<string, string>>({});

  const categoriesQuery = useQuery<{ data: MachineryCategorySummary[] }>({
    queryKey: ['machinery-categories'],
    queryFn: () => apiFetch('/machinery/categories'),
  });

  const manufacturersQuery = useQuery<{ data: MachineryManufacturerSummary[] }>({
    queryKey: ['machinery-manufacturers'],
    queryFn: () => apiFetch('/machinery/manufacturers'),
  });

  const adminMachineryQuery = useQuery<{ data: AdminMachineryRow[] }>({
    queryKey: ['admin-machinery-all'],
    queryFn: () => apiFetch('/machinery/admin/all'),
  });

  const adminResourcesQuery = useQuery<{ data: Array<MachineryResourceItem & { submittedBy?: { fullName: string } | null }> }>({
    queryKey: ['admin-machinery-resources'],
    queryFn: () => apiFetch('/machinery/admin/resources'),
  });

  const adminAssistanceQuery = useQuery<{
    data: TechnicalAssistanceItem[];
    liaisons: TechnicalLiaisonItem[];
  }>({
    queryKey: ['admin-technical-assistance'],
    queryFn: () => apiFetch('/technical-assistance/admin/all'),
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-machinery-all'] });
    queryClient.invalidateQueries({ queryKey: ['admin-machinery-resources'] });
    queryClient.invalidateQueries({ queryKey: ['admin-technical-assistance'] });
    queryClient.invalidateQueries({ queryKey: ['machinery-categories'] });
    queryClient.invalidateQueries({ queryKey: ['machinery-manufacturers'] });
  };

  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      publishNow,
    }: {
      id: string;
      decision: KnowledgeReviewDecision;
      publishNow: boolean;
    }) =>
      apiFetch(`/machinery/admin/items/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, notes: reviewNotes, publishNow }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Machinery review recorded.');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Review action failed.'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: MachineryKnowledgeStatus }) =>
      apiFetch(`/machinery/admin/items/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Machinery status updated.');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Status update failed.'),
  });

  const addComponentMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/machinery/admin/items/${selectedId}/components`, {
        method: 'POST',
        body: JSON.stringify({
          name: compName,
          subsystem: compSubsystem,
          purpose: compPurpose,
        }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Component added to machinery profile.');
      setCompName('');
      setCompSubsystem('');
      setCompPurpose('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Add component failed.'),
  });

  const upsertSectionMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/machinery/admin/items/${selectedId}/sections`, {
        method: 'PUT',
        body: JSON.stringify({
          sectionType: secType,
          learningLevel: secLevel,
          title: secTitle,
          content: secContent,
          isGeneralEducational: true,
        }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Knowledge section saved.');
      setSecTitle('');
      setSecContent('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Save section failed.'),
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      apiFetch('/machinery/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ code: catCode, name: catName, description: catDesc }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Machinery category created.');
      setCatCode('');
      setCatName('');
      setCatDesc('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Create category failed.'),
  });

  const createManufacturerMutation = useMutation({
    mutationFn: () =>
      apiFetch('/machinery/admin/manufacturers', {
        method: 'POST',
        body: JSON.stringify({ name: mfrName, country: mfrCountry || null }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Verified manufacturer created.');
      setMfrName('');
      setMfrCountry('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Create manufacturer failed.'),
  });

  const createMachineryMutation = useMutation({
    mutationFn: () =>
      apiFetch('/machinery/admin/items', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: newMachCatId,
          name: newMachName,
          subcategory: newMachSubcat,
          classification: newMachClass,
          typicalEnvironment: newMachEnv,
          summary: newMachSummary,
        }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Machinery draft created.');
      setNewMachName('');
      setNewMachSubcat('');
      setNewMachClass('');
      setNewMachEnv('');
      setNewMachSummary('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Create machinery failed.'),
  });

  const bulkImportMutation = useMutation({
    mutationFn: () => {
      const parsed = JSON.parse(bulkJson) as unknown;
      return apiFetch<{ importedCount: number }>('/machinery/admin/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ items: parsed }),
      });
    },
    onSuccess: (res) => {
      setErrorBanner('');
      setBanner(`Bulk metadata import created ${res.importedCount} DRAFT machinery shells.`);
      setBulkJson('');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Bulk import failed.'),
  });

  const verifyResourceMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiFetch(`/machinery/admin/resources/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ approve }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Resource verification updated.');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Resource verification failed.'),
  });

  const manageAssistanceMutation = useMutation({
    mutationFn: ({
      id,
      status,
      liaisonId,
      resolutionNotes,
    }: {
      id: string;
      status?: string;
      liaisonId?: string;
      resolutionNotes?: string;
    }) =>
      apiFetch(`/technical-assistance/${id}/manage`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...(status ? { status } : {}),
          ...(liaisonId ? { liaisonId } : {}),
          ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
        }),
      }),
    onSuccess: () => {
      setErrorBanner('');
      setBanner('Technical Assistance request updated.');
      refreshAll();
    },
    onError: (err) => setErrorBanner(err instanceof Error ? err.message : 'Update assistance failed.'),
  });

  const filteredMachinery = (adminMachineryQuery.data?.data ?? []).filter((m) =>
    statusFilter ? m.status === statusFilter : true,
  );

  return (
    <DashboardShell
      allowedRoles={[UserRole.ADMIN]}
      title="Knowledge Hub Administration"
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Machinery Knowledge Hub CMS</h1>
            <p className="text-xs text-slate-600">
              Editorial verification queue, progressive section authoring, bulk metadata drafts,
              resource verification, and Technical Assistance triage.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['profiles', 'Profiles & Review'],
                ['create', 'Author & Bulk Import'],
                ['resources', 'Resources Verification'],
                ['assistance', 'Technical Assistance'],
              ] as Array<[AdminTab, string]>
            ).map(([key, label]) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={tab === key ? 'secondary' : 'outline'}
                onClick={() => setTab(key)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {banner ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {banner}
          </div>
        ) : null}

        {errorBanner ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errorBanner}
          </div>
        ) : null}

        {tab === 'profiles' ? (
          <div className="space-y-6">
            <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-navy-900">
                <span>Filter Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All Statuses ({adminMachineryQuery.data?.data.length ?? 0})</option>
                  {Object.values(MachineryKnowledgeStatus).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                aria-label="Default review notes"
                placeholder="Editorial review notes (min 5 chars)..."
                className="min-w-[280px] flex-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs"
              />
            </Card>

            {adminMachineryQuery.isLoading ? (
              <LoadingState />
            ) : adminMachineryQuery.isError ? (
              <ErrorState message="Could not load admin machinery records." />
            ) : filteredMachinery.length === 0 ? (
              <EmptyState title="No machinery records" description="Try another status filter." />
            ) : (
              <div className="space-y-3">
                {filteredMachinery.map((m) => (
                  <article key={m.id}>
                    <Card className="p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                            Cat {m.category.code}
                          </span>
                          <h2 className="text-base font-bold text-navy-900">{m.name}</h2>
                          <StatusBadge status={m.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {m.subcategory} · Author: {m.author?.fullName ?? 'System'} · Manufacturer:{' '}
                          {m.manufacturer?.name ?? 'Not yet verified'} · Sections:{' '}
                          {m._count.sections} · Components: {m._count.components} · Refs:{' '}
                          {m._count.resources}
                        </p>
                        {m.missingFieldsNotes ? (
                          <p className="mt-1 text-xs text-amber-800">
                            Missing Notes: {m.missingFieldsNotes}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedId(selectedId === m.id ? '' : m.id)}
                        >
                          {selectedId === m.id ? 'Close Editor' : 'Add Sections/Components'}
                        </Button>
                        {m.status !== MachineryKnowledgeStatus.PUBLISHED ? (
                          <Button
                            size="sm"
                            onClick={() =>
                              reviewMutation.mutate({
                                id: m.id,
                                decision: KnowledgeReviewDecision.APPROVED,
                                publishNow: true,
                              })
                            }
                          >
                            Approve &amp; Publish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              statusMutation.mutate({
                                id: m.id,
                                status: MachineryKnowledgeStatus.ARCHIVED,
                              })
                            }
                          >
                            Archive
                          </Button>
                        )}
                      </div>
                    </div>

                    {selectedId === m.id ? (
                      <div className="grid gap-4 border-t border-surface-border pt-4 md:grid-cols-2">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            addComponentMutation.mutate();
                          }}
                          className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs"
                        >
                          <p className="font-bold text-navy-900">Add Searchable Component</p>
                          <input
                            required
                            value={compName}
                            onChange={(e) => setCompName(e.target.value)}
                            placeholder="Component name"
                            className="w-full rounded border border-surface-border bg-white px-2.5 py-1.5"
                          />
                          <input
                            required
                            value={compSubsystem}
                            onChange={(e) => setCompSubsystem(e.target.value)}
                            placeholder="Subsystem"
                            className="w-full rounded border border-surface-border bg-white px-2.5 py-1.5"
                          />
                          <textarea
                            required
                            rows={2}
                            minLength={10}
                            value={compPurpose}
                            onChange={(e) => setCompPurpose(e.target.value)}
                            placeholder="Purpose (min 10 chars)"
                            className="w-full rounded border border-surface-border bg-white px-2.5 py-1.5"
                          />
                          <Button type="submit" size="sm" disabled={addComponentMutation.isPending}>
                            Save Component
                          </Button>
                        </form>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            upsertSectionMutation.mutate();
                          }}
                          className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs"
                        >
                          <p className="font-bold text-navy-900">Upsert Learning-Level Section</p>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={secType}
                              onChange={(e) => setSecType(e.target.value)}
                              className="rounded border border-surface-border bg-white px-2 py-1.5"
                            >
                              {Object.values(MachinerySectionType).map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                            <select
                              value={secLevel}
                              onChange={(e) => setSecLevel(e.target.value)}
                              className="rounded border border-surface-border bg-white px-2 py-1.5"
                            >
                              {Object.values(KnowledgeLearningLevel).map((l) => (
                                <option key={l} value={l}>
                                  {l}
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            required
                            minLength={3}
                            value={secTitle}
                            onChange={(e) => setSecTitle(e.target.value)}
                            placeholder="Section title"
                            className="w-full rounded border border-surface-border bg-white px-2.5 py-1.5"
                          />
                          <textarea
                            required
                            rows={3}
                            minLength={20}
                            value={secContent}
                            onChange={(e) => setSecContent(e.target.value)}
                            placeholder="Educational content (min 20 chars)"
                            className="w-full rounded border border-surface-border bg-white px-2.5 py-1.5"
                          />
                          <Button type="submit" size="sm" disabled={upsertSectionMutation.isPending}>
                            Save Section
                          </Button>
                        </form>
                      </div>
                    ) : null}
                    </Card>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {tab === 'create' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-navy-900">Create Draft Machinery Profile</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMachineryMutation.mutate();
                }}
                className="space-y-3 text-sm"
              >
                <select
                  required
                  value={newMachCatId}
                  onChange={(e) => setNewMachCatId(e.target.value)}
                  className="w-full rounded-lg border border-surface-border bg-white px-3 py-2"
                >
                  <option value="">Select Category...</option>
                  {(categoriesQuery.data?.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}: {c.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  minLength={3}
                  value={newMachName}
                  onChange={(e) => setNewMachName(e.target.value)}
                  placeholder="Machinery Name"
                  className="w-full rounded-lg border border-surface-border px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    minLength={2}
                    value={newMachSubcat}
                    onChange={(e) => setNewMachSubcat(e.target.value)}
                    placeholder="Subcategory"
                    className="rounded-lg border border-surface-border px-3 py-2"
                  />
                  <input
                    required
                    minLength={2}
                    value={newMachClass}
                    onChange={(e) => setNewMachClass(e.target.value)}
                    placeholder="Classification"
                    className="rounded-lg border border-surface-border px-3 py-2"
                  />
                </div>
                <input
                  required
                  minLength={3}
                  value={newMachEnv}
                  onChange={(e) => setNewMachEnv(e.target.value)}
                  placeholder="Typical Operational Environment"
                  className="w-full rounded-lg border border-surface-border px-3 py-2"
                />
                <textarea
                  required
                  rows={3}
                  minLength={20}
                  value={newMachSummary}
                  onChange={(e) => setNewMachSummary(e.target.value)}
                  placeholder="Verified technical summary (min 20 chars)"
                  className="w-full rounded-lg border border-surface-border px-3 py-2"
                />
                <Button type="submit" disabled={createMachineryMutation.isPending}>
                  Create Draft Machinery
                </Button>
              </form>
            </Card>

            <div className="space-y-6">
              <Card className="p-6 space-y-3">
                <h2 className="text-base font-bold text-navy-900">
                  Bulk Metadata Import (Always Saved as DRAFT)
                </h2>
                <textarea
                  rows={4}
                  value={bulkJson}
                  onChange={(e) => setBulkJson(e.target.value)}
                  placeholder='[{"categoryCode":"B","subcategory":"Auxiliary Pumps","name":"Gear Oil Pump","classification":"Positive Displacement","typicalEnvironment":"Engine room lube transfer","summary":"Educational overview of gear oil transfer pumps in marine auxiliary loops."}]'
                  className="w-full rounded-lg border border-surface-border p-3 font-mono text-xs"
                />
                <Button
                  type="button"
                  onClick={() => bulkImportMutation.mutate()}
                  disabled={bulkImportMutation.isPending || !bulkJson.trim()}
                >
                  Import JSON as Drafts
                </Button>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="text-base font-bold text-navy-900">Add Category or Verified Manufacturer</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createCategoryMutation.mutate();
                  }}
                  className="grid gap-2 sm:grid-cols-3 text-xs"
                >
                  <input
                    required
                    value={catCode}
                    onChange={(e) => setCatCode(e.target.value)}
                    placeholder="Code (e.g., F)"
                    className="rounded border border-surface-border px-2.5 py-1.5"
                  />
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category name"
                    className="rounded border border-surface-border px-2.5 py-1.5"
                  />
                  <Button type="submit" size="sm">
                    Add Category
                  </Button>
                  <input
                    required
                    minLength={10}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Category description (min 10 chars)"
                    className="sm:col-span-3 rounded border border-surface-border px-2.5 py-1.5"
                  />
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createManufacturerMutation.mutate();
                  }}
                  className="grid gap-2 sm:grid-cols-3 text-xs border-t border-surface-border pt-3"
                >
                  <input
                    required
                    value={mfrName}
                    onChange={(e) => setMfrName(e.target.value)}
                    placeholder="Manufacturer name"
                    className="rounded border border-surface-border px-2.5 py-1.5"
                  />
                  <input
                    value={mfrCountry}
                    onChange={(e) => setMfrCountry(e.target.value)}
                    placeholder="Country (optional)"
                    className="rounded border border-surface-border px-2.5 py-1.5"
                  />
                  <Button type="submit" size="sm">
                    Add Manufacturer ({manufacturersQuery.data?.data.length ?? 0})
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        ) : null}

        {tab === 'resources' ? (
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900">Technical Resources Verification Queue</h2>
            {adminResourcesQuery.isLoading ? (
              <LoadingState />
            ) : (adminResourcesQuery.data?.data.length ?? 0) === 0 ? (
              <EmptyState title="No resources" description="No technical references submitted yet." />
            ) : (
              <div className="space-y-3">
                {adminResourcesQuery.data?.data.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-border p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy-900">{r.title}</span>
                        <StatusBadge status={r.verificationStatus} />
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="text-slate-600">
                        {r.publisher} · {r.machinery?.name ?? 'General'} · URL: {r.sourceUrl}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => verifyResourceMutation.mutate({ id: r.id, approve: true })}
                      >
                        Verify &amp; Publish
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => verifyResourceMutation.mutate({ id: r.id, approve: false })}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ) : null}

        {tab === 'assistance' ? (
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900">
              Private Technical Assistance Requests &amp; Liaison Assignment
            </h2>
            {adminAssistanceQuery.isLoading ? (
              <LoadingState />
            ) : (adminAssistanceQuery.data?.data.length ?? 0) === 0 ? (
              <EmptyState
                title="No Technical Assistance requests"
                description="Submitted requests from mariners and engineers will appear here."
              />
            ) : (
              <div className="space-y-4">
                {adminAssistanceQuery.data?.data.map((req) => (
                  <article
                    key={req.id}
                    className="rounded-xl border border-surface-border bg-slate-50 p-4 text-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-navy-900">{req.issueTitle}</p>
                        <p className="text-slate-600">
                          Requester: {req.requester?.fullName ?? req.requesterId} · Machinery:{' '}
                          <strong>{req.machineryName}</strong>
                        </p>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-slate-700">{req.description}</p>

                    <div className="grid gap-2 sm:grid-cols-4">
                      <select
                        value={assistanceLiaison[req.id] ?? req.liaison?.id ?? ''}
                        onChange={(e) =>
                          setAssistanceLiaison((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        aria-label={`Assign liaison for ${req.issueTitle}`}
                        className="rounded border border-surface-border bg-white px-2.5 py-1.5"
                      >
                        <option value="">Assign Technical Liaison...</option>
                        {(adminAssistanceQuery.data?.liaisons ?? []).map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.user?.fullName ?? l.id} ({l.specialties})
                          </option>
                        ))}
                      </select>

                      <select
                        value={assistanceStatus[req.id] ?? req.status}
                        onChange={(e) =>
                          setAssistanceStatus((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        aria-label={`Status for ${req.issueTitle}`}
                        className="rounded border border-surface-border bg-white px-2.5 py-1.5"
                      >
                        {Object.values(TechnicalAssistanceStatus).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <input
                        value={assistanceNotes[req.id] ?? req.resolutionNotes ?? ''}
                        onChange={(e) =>
                          setAssistanceNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Resolution notes..."
                        className="rounded border border-surface-border bg-white px-2.5 py-1.5"
                      />

                      <Button
                        size="sm"
                        onClick={() =>
                          manageAssistanceMutation.mutate({
                            id: req.id,
                            status: assistanceStatus[req.id],
                            liaisonId: assistanceLiaison[req.id] || undefined,
                            resolutionNotes: assistanceNotes[req.id],
                          })
                        }
                      >
                        Save Assignment
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Card>
        ) : null}
      </div>
    </DashboardShell>
  );
}
