import { PublicShell } from '@/components/layout/site-shell';
import { Card } from '@/components/ui/primitives';

export default function PrivacyPolicyPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-navy-900">Privacy Policy</h1>
        <Card className="p-6 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            This Privacy Policy describes how Maritime Talent &amp; Technical Services Hub handles
            account information, career evidence, organisation records, and restricted technical
            service coordination details.
          </p>
          <h2 className="text-base font-semibold text-navy-900">1. Data Minimisation &amp; Access</h2>
          <p>
            Candidate contact details (email and phone) are hidden from public directory searches
            and disclosed only to the profile owner, platform administrators, or organisations with
            an active application or engagement relationship.
          </p>
          <h2 className="text-base font-semibold text-navy-900">2. Technical Confidentiality</h2>
          <p>
            Restricted operational fields inside Technical Service Requests are strictly scoped to
            the requesting organisation, selected service provider, and platform administrators.
          </p>
          <h2 className="text-base font-semibold text-navy-900">3. Security &amp; Sessions</h2>
          <p>
            Authentication sessions use HttpOnly cookies and hashed credentials. Sensitive audit
            trails are maintained for verification, moderation, and engagement accountability.
          </p>
        </Card>
      </div>
    </PublicShell>
  );
}

