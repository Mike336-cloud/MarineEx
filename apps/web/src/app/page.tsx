import { MARITIME_DISCLAIMER } from '@marinex/shared';
import {
  Anchor,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/site-shell';
import { Card } from '@/components/ui/primitives';

export default function LandingPage() {
  return (
    <PublicShell>
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-navy-700 bg-navy-800 px-3 py-1 text-xs font-medium text-sky-200">
              <Anchor className="h-3.5 w-3.5" />
              Maritime Talent, Training &amp; Technical Coordination
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">
              Connecting Maritime Organisations with Vetted Talent &amp; Authorised Technical
              Services
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg">
              A structured B2B maritime marketplace for jobs, supervised cadet placements, freelance
              engineering coordination, accredited training, and authorised technical service
              liaison.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-2 rounded-lg bg-ocean-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ocean-500"
              >
                Browse Opportunities
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/talent"
                className="inline-flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
              >
                Discover Talent
              </Link>
              <Link
                href="/technical-services"
                className="inline-flex items-center gap-2 rounded-lg border border-navy-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-navy-800"
              >
                Technical Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <Briefcase className="h-6 w-6 text-ocean-600" />
            <h2 className="mt-3 text-base font-semibold text-navy-900">Structured Marketplace</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Post and discover full-time roles, short-term contracts, graduate placements, and
              supervised cadetships.
            </p>
            <Link
              href="/opportunities"
              className="mt-3 inline-block text-xs font-semibold text-ocean-600 hover:underline"
            >
              Explore Opportunities →
            </Link>
          </Card>

          <Card className="p-5">
            <Users className="h-6 w-6 text-ocean-600" />
            <h2 className="mt-3 text-base font-semibold text-navy-900">Evidence-Backed Talent</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Review structured skills, qualifications, sea/yard experience, and admin-reviewed
              document records.
            </p>
            <Link
              href="/talent"
              className="mt-3 inline-block text-xs font-semibold text-ocean-600 hover:underline"
            >
              Browse Talent Directory →
            </Link>
          </Card>

          <Card className="p-5">
            <Wrench className="h-6 w-6 text-ocean-600" />
            <h2 className="mt-3 text-base font-semibold text-navy-900">
              Technical Service Liaison
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Coordinate restricted technical requests with authorised providers and log human-signed
              resolutions.
            </p>
            <Link
              href="/technical-services"
              className="mt-3 inline-block text-xs font-semibold text-ocean-600 hover:underline"
            >
              Technical Services Hub →
            </Link>
          </Card>

          <Card className="p-5">
            <GraduationCap className="h-6 w-6 text-ocean-600" />
            <h2 className="mt-3 text-base font-semibold text-navy-900">Maritime Training</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Connect learners and technicians with workshops, safety familiarisation, and practical
              readiness programmes.
            </p>
            <Link
              href="/training"
              className="mt-3 inline-block text-xs font-semibold text-ocean-600 hover:underline"
            >
              View Training Courses →
            </Link>
          </Card>
        </div>
      </section>

      <section className="border-t border-surface-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold text-navy-900">
                Built for Accountability &amp; Maritime Safety Boundaries
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Every workflow—from shortlisting and milestone reviews to technical service sign-offs
                and qualification checks—enforces role-based permissions and immutable audit trails.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Milestone-driven engagement tracking with deliverables, revisions, and verified
                    completion.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Verification badges reflect submitted evidence review—never automatic competency
                    certification.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Continuity knowledge records require explicit review and approval by authorised
                    personnel.
                  </span>
                </li>
              </ul>
            </div>

            <Card className="bg-slate-50 p-6">
              <h3 className="text-base font-semibold text-navy-900">Get Started by Role</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Link
                  href="/register"
                  className="rounded-lg border border-surface-border bg-white p-3 text-sm hover:border-ocean-500"
                >
                  <p className="font-semibold text-navy-900">Candidate / Cadet</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Build profile, apply for placements, and track milestones.
                  </p>
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-surface-border bg-white p-3 text-sm hover:border-ocean-500"
                >
                  <p className="font-semibold text-navy-900">Maritime Employer</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Publish roles, shortlist applicants, and manage engagements.
                  </p>
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-surface-border bg-white p-3 text-sm hover:border-ocean-500"
                >
                  <p className="font-semibold text-navy-900">Technical Service Provider</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Respond to technical requests and log authorised updates.
                  </p>
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-surface-border bg-white p-3 text-sm hover:border-ocean-500"
                >
                  <p className="font-semibold text-navy-900">Training Provider</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Publish courses, admit learners, and record completions.
                  </p>
                </Link>
              </div>
              <p className="mt-4 text-xs text-slate-600">{MARITIME_DISCLAIMER}</p>
            </Card>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
