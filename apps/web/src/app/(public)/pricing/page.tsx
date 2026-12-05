'use client';

import {
  BillingCycle,
  calculateEngagementPricing,
  CompensationType,
  evaluateUpgradeRecommendation,
  PLAN_ENTITLEMENTS,
  PricingTier,
} from '@marinex/shared';
import { Calculator, CheckCircle2, Info, ShieldCheck, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PublicShell } from '@/components/layout/site-shell';
import { Card } from '@/components/ui/primitives';

const ORDERED_TIERS = [PricingTier.BASIC, PricingTier.PRO, PricingTier.MAX];

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('MONTHLY');
  const [calcTier, setCalcTier] = useState<PricingTier>(PricingTier.BASIC);
  const [calcContractKes, setCalcContractKes] = useState<number>(120_000);
  const [calcCompType, setCalcCompType] = useState<CompensationType>(CompensationType.FIXED_PROJECT);
  const [monthlyVolumeKes, setMonthlyVolumeKes] = useState<number>(350_000);

  const breakdown = useMemo(
    () =>
      calculateEngagementPricing({
        tier: calcTier,
        grossContractKes: Number.isFinite(calcContractKes) ? calcContractKes : 0,
        compensationType: calcCompType,
        monthlyOrgVolumeKes: Number.isFinite(monthlyVolumeKes) ? monthlyVolumeKes : 0,
        applyKenyaVat: true,
      }),
    [calcTier, calcContractKes, calcCompType, monthlyVolumeKes],
  );

  const recommendation = useMemo(
    () =>
      evaluateUpgradeRecommendation({
        currentTier: PricingTier.BASIC,
        monthlyPaidContractVolumeKes: Number.isFinite(monthlyVolumeKes) ? monthlyVolumeKes : 0,
      }),
    [monthlyVolumeKes],
  );

  return (
    <PublicShell>
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-200">
                Trust-First Kenyan Shilling (KSh / KES) Pricing
              </span>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Start Free on Basic — Upgrade to Pro or Max as You Scale
              </h1>
              <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                First-time maritime employers, service providers, training institutes, and learners
                start at <strong>KSh 0/month</strong> to test workflows and build trust. Paid
                upgrades unlock higher team quotas, lower transaction fees, and priority support.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-navy-700 bg-navy-800 p-1 text-xs">
              <button
                type="button"
                onClick={() => setBillingCycle('MONTHLY')}
                className={`rounded-lg px-3.5 py-2 font-medium transition ${
                  billingCycle === 'MONTHLY' ? 'bg-ocean-600 text-white' : 'text-slate-300'
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('ANNUAL')}
                className={`rounded-lg px-3.5 py-2 font-medium transition ${
                  billingCycle === 'ANNUAL' ? 'bg-ocean-600 text-white' : 'text-slate-300'
                }`}
              >
                Annual (2 Months Free)
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
        <div className="rounded-xl border border-ocean-200 bg-ocean-50 p-4 text-xs text-navy-900 flex items-start gap-3">
          <Info className="h-4 w-4 text-ocean-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Billing Implementation Status (KES Ledger &amp; Quota Engine)</p>
            <p className="mt-1 text-slate-700">
              Pricing entitlements and KES fee calculations follow our deterministic shared billing
              rules. The platform currently logs <strong>KES</strong> engagement budgets and
              milestone ledger records; live M-Pesa Daraja, PesaLink, and escrow deductions activate
              at commercial rollout.
            </p>
          </div>
        </div>

        <section className="grid gap-6 lg:grid-cols-3">
          {ORDERED_TIERS.map((tierKey) => {
            const plan = PLAN_ENTITLEMENTS[tierKey];
            const isPro = tierKey === PricingTier.PRO;
            const isFree = tierKey === PricingTier.BASIC;
            const displayedPrice = isFree
              ? 'KSh 0'
              : billingCycle === 'MONTHLY'
                ? `KSh ${plan.monthlyPriceKes.toLocaleString('en-KE')}`
                : `KSh ${plan.annualPriceKes.toLocaleString('en-KE')}`;

            return (
              <Card
                key={plan.tier}
                className={`flex flex-col justify-between p-6 ${
                  isPro ? 'border-ocean-600 ring-2 ring-ocean-100' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-navy-900">{plan.name}</h2>
                    {isFree ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Recommended Start
                      </span>
                    ) : isPro ? (
                      <span className="rounded-full bg-ocean-50 px-2.5 py-0.5 text-[11px] font-semibold text-ocean-700">
                        Most Popular Upgrade
                      </span>
                    ) : (
                      <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Fleet &amp; OEM
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-3xl font-bold text-navy-900">{displayedPrice}</p>
                  <p className="mt-1 text-xs font-medium text-ocean-700">
                    {isFree
                      ? 'Free forever · no card or deposit needed'
                      : billingCycle === 'MONTHLY'
                        ? 'per organisation / month'
                        : `per year (equivalent to KSh ${Math.round(plan.annualPriceKes / 12).toLocaleString('en-KE')}/month)`}
                  </p>
                  <p className="mt-3 text-sm text-slate-600">{plan.tagline}</p>

                  <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-ocean-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={isFree ? '/register' : '/knowledge-hub/assistance'}
                  className={`mt-6 block rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition ${
                    isPro
                      ? 'bg-ocean-600 text-white hover:bg-ocean-500'
                      : isFree
                        ? 'bg-navy-900 text-white hover:bg-navy-800'
                        : 'border border-surface-border text-navy-900 hover:bg-slate-50'
                  }`}
                >
                  {isFree ? 'Start Free on Basic' : `Request ${plan.name} Upgrade`}
                </Link>
              </Card>
            );
          })}
        </section>

        <Card className="p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Calculator className="h-5 w-5 text-ocean-600" />
              Interactive KSh Fee &amp; Upgrade Breakeven Calculator
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Model exact employer fees, contractor payouts, Kenya 16% VAT on platform fees, and
              when Pro or Max saves your organisation money automatically.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <label htmlFor="calc-tier" className="mb-1 block font-medium text-slate-700">
                Organisation Plan Tier
              </label>
              <select
                id="calc-tier"
                value={calcTier}
                onChange={(e) => setCalcTier(e.target.value as PricingTier)}
                className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                <option value={PricingTier.BASIC}>Basic (Free — 8% fee)</option>
                <option value={PricingTier.PRO}>Pro (KSh 4,500/mo — 6% fee)</option>
                <option value={PricingTier.MAX}>Max (KSh 15,000/mo — 4% fee)</option>
              </select>
            </div>

            <div>
              <label htmlFor="calc-comp-type" className="mb-1 block font-medium text-slate-700">
                Engagement Type
              </label>
              <select
                id="calc-comp-type"
                value={calcCompType}
                onChange={(e) => setCalcCompType(e.target.value as CompensationType)}
                className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
              >
                <option value={CompensationType.FIXED_PROJECT}>Fixed Contract / Project</option>
                <option value={CompensationType.DAILY_RATE}>Daily Specialist Rate</option>
                <option value={CompensationType.MONTHLY_SALARY}>Monthly Salaried Placement</option>
                <option value={CompensationType.STIPEND}>Cadetship / Internship Stipend (0%)</option>
              </select>
            </div>

            <div>
              <label htmlFor="calc-contract-kes" className="mb-1 block font-medium text-slate-700">
                Contract Gross Value (KES)
              </label>
              <input
                id="calc-contract-kes"
                type="number"
                min={0}
                step={5000}
                value={calcContractKes}
                onChange={(e) => setCalcContractKes(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="calc-monthly-vol" className="mb-1 block font-medium text-slate-700">
                Org Monthly Volume (KES)
              </label>
              <input
                id="calc-monthly-vol"
                type="number"
                min={0}
                step={50000}
                value={monthlyVolumeKes}
                onChange={(e) => setMonthlyVolumeKes(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="rounded-lg border border-surface-border bg-slate-50 p-3.5">
              <p className="text-slate-500">Organisation Platform Fee</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                KSh {breakdown.employerFeeBeforeTaxKes.toLocaleString('en-KE')}
              </p>
              <p className="text-slate-600">
                Rate: {(breakdown.effectiveEmployerRate * 100).toFixed(0)}%
                {breakdown.volumeDiscountApplied ? ' (Volume tier applied)' : ''}
              </p>
            </div>

            <div className="rounded-lg border border-surface-border bg-slate-50 p-3.5">
              <p className="text-slate-500">Total Org Payable (incl. 16% Fee VAT)</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                KSh {breakdown.totalEmployerPayableKes.toLocaleString('en-KE')}
              </p>
              <p className="text-slate-600">
                VAT on fee: KSh {breakdown.employerFeeVatKes.toLocaleString('en-KE')}
              </p>
            </div>

            <div className="rounded-lg border border-surface-border bg-slate-50 p-3.5">
              <p className="text-slate-500">Net Talent Payout</p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                KSh {breakdown.netContractorPayoutKes.toLocaleString('en-KE')}
              </p>
              <p className="text-slate-600">
                Talent fee: KSh {breakdown.contractorFeeKes.toLocaleString('en-KE')} (
                {(breakdown.effectiveContractorRate * 100).toFixed(0)}%)
              </p>
            </div>

            <div className="rounded-lg border border-ocean-200 bg-ocean-50 p-3.5">
              <p className="font-semibold text-ocean-800">Plan Recommendation at Monthly Volume</p>
              <p className="mt-1 text-sm font-bold text-navy-900">
                {PLAN_ENTITLEMENTS[recommendation.recommendedTier].name}
              </p>
              <p className="mt-0.5 text-slate-700">{recommendation.reason}</p>
            </div>
          </div>

          {breakdown.appliedCapNotice ? (
            <p className="text-xs font-medium text-emerald-700">{breakdown.appliedCapNotice}</p>
          ) : null}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-900">
            Plan Entitlements &amp; Fee Comparison (Basic Free vs. Pro vs. Max)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-surface-border text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Feature / Rule</th>
                  <th className="py-2.5 pr-4 font-semibold">Basic (Free)</th>
                  <th className="py-2.5 pr-4 font-semibold">Pro</th>
                  <th className="py-2.5 font-semibold">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Monthly Subscription</td>
                  <td className="py-3 pr-4 font-semibold text-emerald-700">KSh 0</td>
                  <td className="py-3 pr-4">KSh 4,500</td>
                  <td className="py-3">KSh 15,000</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Active Opportunity Posts</td>
                  <td className="py-3 pr-4">2 concurrent</td>
                  <td className="py-3 pr-4">15 concurrent</td>
                  <td className="py-3">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Technical Service Requests</td>
                  <td className="py-3 pr-4">1 / month</td>
                  <td className="py-3 pr-4">Unlimited</td>
                  <td className="py-3">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Team Member Seats</td>
                  <td className="py-3 pr-4">1 (Owner)</td>
                  <td className="py-3 pr-4">5 seats</td>
                  <td className="py-3">25 seats</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Marine AI Daily Quota</td>
                  <td className="py-3 pr-4">10 queries / day</td>
                  <td className="py-3 pr-4">100 queries / day</td>
                  <td className="py-3">500 queries / day</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Settled Paid Engagement Fee</td>
                  <td className="py-3 pr-4">8% org / 5% contract</td>
                  <td className="py-3 pr-4">6% org / 3% contract</td>
                  <td className="py-3">4% org / 2% contract</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Cadetship &amp; Internship Fee</td>
                  <td className="py-3 pr-4 text-emerald-700 font-semibold">0% (Always Waived)</td>
                  <td className="py-3 pr-4 text-emerald-700 font-semibold">0% (Always Waived)</td>
                  <td className="py-3 text-emerald-700 font-semibold">0% (Always Waived)</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-navy-900">Single Contract Fee Cap</td>
                  <td className="py-3 pr-4">KSh 100,000</td>
                  <td className="py-3 pr-4">KSh 85,000</td>
                  <td className="py-3">KSh 75,000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <section className="grid gap-6 md:grid-cols-2">
          <Card className="p-6 space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-ocean-600" />
              Why Basic Free First, Then Pro &amp; Max?
            </h2>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
              <li>
                <strong>1. Zero Trust Barrier:</strong> Coastal employers, yards, and technicians test
                real profiles, applications, and Machinery Knowledge guides with zero upfront fee.
              </li>
              <li>
                <strong>2. Natural Upgrade Economics:</strong> An employer hiring ~KSh 250,000/month
                pays KSh 20,000 in Basic 8% fees versus KSh 19,500 total on Pro (KSh 4,500 + 6%), so
                Pro pays for itself immediately while unlocking 5 team seats.
              </li>
              <li>
                <strong>3. Volume &amp; Annual Protection:</strong> High-volume operators above{' '}
                <strong>KSh 1,000,000/month</strong> receive automatic <strong>5%</strong> ceiling
                rates on Basic, with annual CPI reviews governed under the Consumer Protection Act, 2012.
              </li>
            </ul>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-ocean-600" />
              Kenyan Commercial &amp; Tax Transparency
            </h2>
            <p className="text-xs leading-relaxed text-slate-700">
              All rates are stated in <strong>Kenya Shillings (KES)</strong>. Statutory 16% VAT
              applies strictly to the platform coordination fee—never to the candidate&apos;s or
              contractor&apos;s principal payout. Full statutory terms apply under our{' '}
              <Link href="/terms" className="font-semibold text-ocean-700 hover:underline">
                Kenyan-Law Terms and Conditions
              </Link>
              .
            </p>
          </Card>
        </section>
      </div>
    </PublicShell>
  );
}
