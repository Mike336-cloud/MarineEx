'use client';

import {
  MachineryResourceType,
  PaginatedResponse,
  ResourceSourceAuthority,
} from '@marinex/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileCheck2, Lock, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Button, Card, LoadingState } from '@/components/ui/primitives';
import { MachineryCategorySummary, MachineryListItem } from '@/features/knowledge-hub/types';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';

export default function KnowledgeHubContributePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [mode, setMode] = useState<'machinery' | 'resource'>('machinery');

  // Machinery submission state
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [name, setName] = useState('');
  const [classification, setClassification] = useState('');
  const [modelSummary, setModelSummary] = useState('');
  const [typicalEnvironment, setTypicalEnvironment] = useState('');
  const [summary, setSummary] = useState('');
  const [submitForReview, setSubmitForReview] = useState(true);
  const [machinerySuccess, setMachinerySuccess] = useState('');

  // Resource submission state
  const [resourceMachineryId, setResourceMachineryId] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [resPublisher, setResPublisher] = useState('');
  const [resType, setResType] = useState<string>(MachineryResourceType.STANDARD_REGULATORY);
  const [resAuthority, setResAuthority] = useState<string>(ResourceSourceAuthority.STANDARDS_BODY);
  const [resUrl, setResUrl] = useState('');
  const [resourceSuccess, setResourceSuccess] = useState('');

  const categoriesQuery = useQuery<{ data: MachineryCategorySummary[] }>({
    queryKey: ['machinery-categories'],
    queryFn: () => apiFetch('/machinery/categories'),
  });

  const machineryListQuery = useQuery<PaginatedResponse<MachineryListItem>>({
    queryKey: ['machinery-list-contribute'],
    queryFn: () => apiFetch('/machinery?limit=50'),
  });

  const contributeMachineryMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string; name: string; status: string }>('/machinery/contribute', {
        method: 'POST',
        body: JSON.stringify({
          categoryId,
          subcategory,
          name,
          classification,
          modelSummary: modelSummary.trim() || null,
          typicalEnvironment,
          summary,
          submitForReview,
        }),
      }),
    onSuccess: (created) => {
      setMachinerySuccess(
        `Submission "${created.name}" saved with status ${created.status}. It will remain hidden from public search until verified and published by an administrator.`,
      );
      setSubcategory('');
      setName('');
      setClassification('');
      setModelSummary('');
      setTypicalEnvironment('');
      setSummary('');
    },
  });

  const submitResourceMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string; title: string; status: string }>(
        `/machinery/${encodeURIComponent(resourceMachineryId)}/resources`,
        {
          method: 'POST',
          body: JSON.stringify({
            machineryId: resourceMachineryId,
            title: resTitle,
            publisher: resPublisher,
            resourceType: resType,
            sourceAuthority: resAuthority,
            sourceUrl: resUrl,
            accessStatus: 'PUBLIC',
            isOfficialManufacturer: resAuthority === ResourceSourceAuthority.OFFICIAL_MANUFACTURER,
          }),
        },
      ),
    onSuccess: (created) => {
      setResourceSuccess(
        `Reference "${created.title}" queued as ${created.status} for source verification.`,
      );
      setResTitle('');
      setResPublisher('');
      setResUrl('');
    },
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <Link
            href="/knowledge-hub"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ocean-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Machinery Knowledge Hub
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-navy-900">
            Contribute Verified Maritime Machinery Knowledge
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Contributors cannot self-approve or directly publish records. All submissions enter as{' '}
            <strong>Draft</strong> or <strong>Under Review</strong> pending independent administrator
            editorial verification.
          </p>
        </div>

        {authLoading ? (
          <LoadingState label="Verifying authentication..." />
        ) : !isAuthenticated ? (
          <Card className="p-8 text-center space-y-4">
            <Lock className="mx-auto h-8 w-8 text-ocean-600" />
            <h2 className="text-lg font-bold text-navy-900">Sign In Required to Contribute</h2>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              Author attribution and audit logging require an authenticated BlueHub account.
            </p>
            <Link
              href="/login?next=/knowledge-hub/contribute"
              className="inline-block rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-500"
            >
              Sign In to Continue
            </Link>
          </Card>
        ) : (
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap gap-2 border-b border-surface-border pb-4">
              <Button
                type="button"
                variant={mode === 'machinery' ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setMode('machinery')}
              >
                <PlusCircle className="h-4 w-4" />
                Propose Machinery Profile
              </Button>
              <Button
                type="button"
                variant={mode === 'resource' ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setMode('resource')}
              >
                <FileCheck2 className="h-4 w-4" />
                Submit External Technical Reference
              </Button>
            </div>

            {mode === 'machinery' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setMachinerySuccess('');
                  contributeMachineryMutation.mutate();
                }}
                className="space-y-4"
              >
                {machinerySuccess ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    {machinerySuccess}
                  </div>
                ) : null}
                {contributeMachineryMutation.isError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {contributeMachineryMutation.error instanceof Error
                      ? contributeMachineryMutation.error.message
                      : 'Contribution failed.'}
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
                    <select
                      required
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select category...</option>
                      {(categoriesQuery.data?.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code}: {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Subcategory *</label>
                    <input
                      required
                      minLength={2}
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      placeholder="e.g., Auxiliary Deck Systems"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Machinery Name *</label>
                    <input
                      required
                      minLength={3}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Marine Fresh Water Generator"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Classification *</label>
                    <input
                      required
                      minLength={2}
                      value={classification}
                      onChange={(e) => setClassification(e.target.value)}
                      placeholder="e.g., Vacuum Evaporator System"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Typical Environment *
                    </label>
                    <input
                      required
                      minLength={3}
                      value={typicalEnvironment}
                      onChange={(e) => setTypicalEnvironment(e.target.value)}
                      placeholder="e.g., Commercial engine rooms & coastal vessels"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Model Summary (leave blank if unverified)
                    </label>
                    <input
                      value={modelSummary}
                      onChange={(e) => setModelSummary(e.target.value)}
                      placeholder="Only include verified models"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Technical Overview * (min 20 characters)
                  </label>
                  <textarea
                    required
                    minLength={20}
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Provide clear educational explanation of purpose and general engineering principles without unverified tolerances..."
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={submitForReview}
                    onChange={(e) => setSubmitForReview(e.target.checked)}
                  />
                  Submit directly into the editorial review queue (Under Review) instead of saving as Draft
                </label>

                <Button type="submit" disabled={contributeMachineryMutation.isPending}>
                  {contributeMachineryMutation.isPending
                    ? 'Submitting...'
                    : 'Submit Machinery Knowledge Draft'}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setResourceSuccess('');
                  submitResourceMutation.mutate();
                }}
                className="space-y-4"
              >
                {resourceSuccess ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    {resourceSuccess}
                  </div>
                ) : null}
                {submitResourceMutation.isError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {submitResourceMutation.error instanceof Error
                      ? submitResourceMutation.error.message
                      : 'Resource submission failed.'}
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Target Machinery Profile *
                  </label>
                  <select
                    required
                    value={resourceMachineryId}
                    onChange={(e) => setResourceMachineryId(e.target.value)}
                    className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select published machinery...</option>
                    {(machineryListQuery.data?.data ?? []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Publication Title *
                    </label>
                    <input
                      required
                      minLength={3}
                      value={resTitle}
                      onChange={(e) => setResTitle(e.target.value)}
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Publisher / Organisation *
                    </label>
                    <input
                      required
                      minLength={2}
                      value={resPublisher}
                      onChange={(e) => setResPublisher(e.target.value)}
                      placeholder="e.g., IMO, ClassNK, IACS, OEM"
                      className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Resource Type</label>
                    <select
                      value={resType}
                      onChange={(e) => setResType(e.target.value)}
                      className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                    >
                      {Object.values(MachineryResourceType).map((t) => (
                        <option key={t} value={t}>
                          {t.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Source Authority
                    </label>
                    <select
                      value={resAuthority}
                      onChange={(e) => setResAuthority(e.target.value)}
                      className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                    >
                      {Object.values(ResourceSourceAuthority).map((a) => (
                        <option key={a} value={a}>
                          {a.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Public Source URL * (must resolve to a genuine source)
                  </label>
                  <input
                    required
                    type="url"
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder="https://www.imo.org/..."
                    className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
                  />
                </div>

                <Button type="submit" disabled={submitResourceMutation.isPending}>
                  {submitResourceMutation.isPending
                    ? 'Submitting...'
                    : 'Submit Reference for Verification'}
                </Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </PublicShell>
  );
}
