import { MARITIME_DISCLAIMER } from '@marinex/shared';
import { PublicShell } from '@/components/layout/site-shell';
import { Card } from '@/components/ui/primitives';

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-navy-900">
          About Maritime Talent &amp; Technical Services Hub
        </h1>
        <Card className="p-6 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Maritime Talent &amp; Technical Services Hub (Marinex) is a specialised B2B maritime
            marketplace and technical coordination workspace designed to bridge maritime
            employers, learners, training providers, and authorised technical service teams.
          </p>
          <p>
            Inspired by structured freelance and contract workflows, the platform manages the
            complete lifecycle from opportunity discovery and proposal evaluation to milestone-based
            engagement delivery and post-completion feedback.
          </p>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <strong>Regulatory &amp; Safety Scope:</strong> {MARITIME_DISCLAIMER}
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}

