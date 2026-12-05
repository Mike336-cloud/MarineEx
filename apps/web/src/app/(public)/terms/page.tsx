import { MARITIME_DISCLAIMER } from '@marinex/shared';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/site-shell';
import { Card } from '@/components/ui/primitives';

export default function TermsPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-navy-900">
            Terms and Conditions (Republic of Kenya)
          </h1>
          <p className="text-xs text-slate-500">
            Governing Framework: Laws of the Republic of Kenya · Effective for Local &amp; B2B
            Platform Use
          </p>
        </div>

        <Card className="p-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>Statutory Notice:</strong> These Terms incorporate Kenyan statutory principles
            for maritime coordination, digital marketplaces, labour compliance, and data protection.
            Formal legal counsel sign-off applies prior to commercial payment processing.
          </p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              1. Governing Law, Contract Formation &amp; Jurisdiction (Cap. 23 &amp; Arbitration Act, 1995)
            </h2>
            <p>
              These Terms and Conditions are governed by and construed in accordance with the{' '}
              <strong>Laws of the Republic of Kenya</strong>, including the{' '}
              <strong>Law of Contract Act (Cap. 23)</strong>. By registering an account, posting an
              opportunity, submitting a technical request, or accepting an engagement offer, you
              form a binding electronic agreement.
            </p>
            <p>
              Platform milestone scopes, deliverables, and pricing disclosures form binding bilateral
              terms between the contracting Organisation and the Talent or Service Provider. Any
              unresolved dispute shall first go through platform moderation, followed by mediation or
              arbitration in <strong>Mombasa or Nairobi</strong> under the{' '}
              <strong>Arbitration Act, 1995 (Laws of Kenya)</strong>, subject to the jurisdiction of
              Kenyan courts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              2. Non-Certification &amp; Maritime Regulatory Compliance (Merchant Shipping Act, 2009 &amp; KMA)
            </h2>
            <p>{MARITIME_DISCLAIMER}</p>
            <p>
              Marinex / BlueHub is a digital coordination marketplace and technical knowledge hub—not
              a maritime administration, flag-state authority, or classification society. Nothing on
              this platform replaces statutory licensing, certificates of competency, vessel survey
              approvals, or harbour clearances issued by the{' '}
              <strong>Kenya Maritime Authority (KMA)</strong>, the{' '}
              <strong>Kenya Ports Authority (KPA)</strong>, or the{' '}
              <strong>International Maritime Organization (IMO) STCW Convention</strong> under the{' '}
              <strong>Merchant Shipping Act, 2009</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              3. Employment, Contracting &amp; Statutory Deductions (Employment Act, 2007)
            </h2>
            <p>
              Marinex acts strictly as a B2B facilitator and is not the statutory employer of
              candidates, cadets, freelancers, or technical providers listed on the platform.
              Organisations engaging personnel for fixed-term, full-time, or internship roles must
              execute compliant written contracts and fulfil all duties under the{' '}
              <strong>Employment Act, 2007</strong>, <strong>Labour Institutions Act</strong>, NITA
              industrial attachment guidelines, PAYE, NSSF, and Social Health Insurance (SHIF)
              regulations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              4. Occupational Safety &amp; Machinery Knowledge Boundaries (OSHA, 2007)
            </h2>
            <p>
              All workshop, dry-dock, port, and vessel operations remain governed by the{' '}
              <strong>Occupational Safety and Health Act (OSHA), 2007</strong>, applicable harbour
              permit-to-work rules, lockout-tagout procedures, and official manufacturer manuals.
            </p>
            <p>
              Machinery Knowledge Hub guides and <strong>Marine Engineering AI Assistant</strong>{' '}
              responses are strictly educational and grounded in verified platform content. Users must
              never substitute AI or educational summaries for official OEM manuals, pressure/torque
              specifications, or qualified marine engineer supervision.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              5. Data Protection &amp; Confidentiality (Data Protection Act, 2019)
            </h2>
            <p>
              Account records, sea-service logs, qualification evidence, and private{' '}
              <strong>Technical Assistance</strong> submissions are processed in accordance with the{' '}
              <strong>Kenya Data Protection Act, 2019</strong> (lawful basis, purpose limitation, data
              minimisation, and data-subject access/correction rights overseen under Office of the
              Data Protection Commissioner principles). See our{' '}
              <Link href="/privacy" className="font-semibold text-ocean-700 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-navy-900">
              6. Commercial Transparency &amp; Cybercrimes Compliance (CPA 2012 &amp; CMCA 2018)
            </h2>
            <p>
              Fee rates, commissions, and subscription adjustments are disclosed upfront in{' '}
              <strong>Kenya Shillings (KES)</strong> in accordance with the{' '}
              <strong>Consumer Protection Act, 2012</strong> (see{' '}
              <Link href="/pricing" className="font-semibold text-ocean-700 hover:underline">
                Platform Pricing
              </Link>
              ). Users are strictly prohibited from submitting forged STCW/academic documents,
              circumventing role-based access controls, scraping proprietary data, or uploading
              pirated OEM manuals, all of which constitute breaches of platform rules and the{' '}
              <strong>Computer Misuse and Cybercrimes Act, 2018</strong>.
            </p>
          </section>
        </Card>
      </div>
    </PublicShell>
  );
}
