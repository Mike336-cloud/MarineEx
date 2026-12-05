import { expect, Page, test } from '@playwright/test';

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD ?? 'MaritimeDemo!2026';

async function signIn(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await expect(page.getByRole('button', { name: /Sign out/i })).toBeVisible();
}

async function signOut(page: Page) {
  const signOutBtn = page.getByRole('button', { name: /Sign out/i });
  if (await signOutBtn.isVisible()) {
    await signOutBtn.click();
    await page.waitForURL(/\/login/);
  }
}

test.describe('Marinex End-to-End Marketplace Workflows', () => {
  test('Workflow 1: Candidate logs in, browses opportunities, applies, and views status', async ({
    page,
  }) => {
    await signIn(page, 'juma.otieno@candidate.demo');

    await page.goto('/opportunities');
    await expect(page.getByRole('heading', { name: 'Maritime Opportunities' })).toBeVisible();

    await page.getByPlaceholder('Search title, organisation, keyword...').fill('Logistics');
    await page.getByRole('link', { name: 'Maritime Logistics Assistant' }).first().click();

    await expect(page.getByRole('heading', { name: 'Maritime Logistics Assistant' })).toBeVisible();
    await page.getByLabel('Proposal / Cover Note').fill(
      'Applying with Mombasa marine engineering and logistics coordination readiness.',
    );
    await page.getByLabel('Relevant Maritime Experience').fill(
      'Supported port clearance checklists and preventive maintenance schedules.',
    );
    await page.getByLabel('Availability').fill('Immediate');
    await page.getByRole('button', { name: 'Submit Application' }).click();

    await expect(page.getByText('Application and proposal submitted successfully.')).toBeVisible();

    await page.goto('/candidate/applications');
    await expect(page.getByText('Maritime Logistics Assistant').first()).toBeVisible();

    await signOut(page);
  });

  test('Workflow 2 & 3: Employer creates opportunity -> shortlists -> offers -> candidate accepts -> milestone -> deliverable -> revision -> resubmit -> complete -> review', async ({
    page,
  }) => {
    const uniqueTitle = `E2E Marine Documentation Contract ${Date.now()}`;

    // 1. Employer creates & publishes opportunity
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto('/employer/opportunities/new');

    await page.getByLabel('Opportunity Title').fill(uniqueTitle);
    await page.getByLabel('Location').fill('Mombasa Island, Kenya');
    await page.getByLabel('Duration').fill('4 weeks');
    await page.getByLabel('Schedule').fill('Mon-Fri, 08:00-17:00 EAT');
    await page.getByLabel('Description').fill(
      'End-to-end E2E test role for supervised technical documentation continuity.',
    );
    await page.getByLabel('Qualification Requirements').fill('Marine technical diploma');
    await page.getByLabel('Expected Deliverables').fill('Approved documentation package');
    await page.getByLabel('Supervision Requirements').fill('Senior engineer review');
    await page.getByLabel('Safety Requirements').fill('Standard port PPE');
    await page.getByRole('button', { name: 'Marine Diesel Maintenance' }).click();
    await page.getByRole('button', { name: 'Create Opportunity' }).click();
    await page.waitForURL('**/employer/opportunities');

    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Find created opportunity URL via Manage Opportunities link
    const oppHref = await page
      .getByRole('link', { name: uniqueTitle })
      .first()
      .getAttribute('href');
    expect(oppHref).toBeTruthy();

    await signOut(page);

    // 2. Candidate applies
    await signIn(page, 'fatuma.hassan@candidate.demo');
    await page.goto(oppHref!);
    await page.getByLabel('Proposal / Cover Note').fill(
      'Experienced in auxiliary piping logs and structured technical documentation.',
    );
    await page.getByLabel('Relevant Maritime Experience').fill(
      'Completed marine engineering workshop logbook reviews in Mombasa.',
    );
    await page.getByLabel('Availability').fill('Immediate');
    await page.getByRole('button', { name: 'Submit Application' }).click();
    await expect(page.getByText('Application and proposal submitted successfully.')).toBeVisible();
    await signOut(page);

    // 3. Employer shortlists and sends offer
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto('/employer/applications');
    const appCard = page
      .locator('[data-testid="application-card"]')
      .filter({ hasText: uniqueTitle })
      .filter({ hasText: 'Fatuma Hassan' })
      .first();
    await appCard.getByRole('button', { name: 'Shortlist' }).click();
    await expect(appCard.getByText('SHORTLISTED')).toBeVisible();

    await appCard.getByRole('button', { name: 'Send Offer' }).click();
    const offerWrapper = appCard.locator('..');
    await offerWrapper.getByPlaceholder('Agreed Amount (KES)').fill('75000');
    await offerWrapper
      .getByPlaceholder('Offer scope / supervision terms...')
      .fill('Supervised milestone contract');
    await offerWrapper.getByRole('button', { name: 'Confirm Offer' }).click();
    await expect(appCard.getByText('OFFERED')).toBeVisible();
    await signOut(page);

    // 4. Candidate accepts offer
    await signIn(page, 'fatuma.hassan@candidate.demo');
    await page.goto('/candidate/applications');
    const candAppCard = page
      .locator('[data-testid="candidate-application-card"]')
      .filter({ hasText: uniqueTitle })
      .first();
    await candAppCard.getByRole('button', { name: 'Accept Offer' }).click();
    await expect(candAppCard.getByText('ACCEPTED')).toBeVisible();
    await signOut(page);

    // 5. Employer adds milestone
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto('/employer/engagements');
    await page.getByRole('link', { name: uniqueTitle }).first().click();
    await page.waitForURL(/\/employer\/engagements\/.+/);
    await page.getByPlaceholder('Milestone title').fill('Phase 1 Logbook Audit');
    await page.getByPlaceholder('Milestone deliverables').fill('Initial equipment matrix');
    await page.getByRole('button', { name: 'Add Milestone' }).click();
    await expect(page.getByText('1. Phase 1 Logbook Audit')).toBeVisible();
    const engUrl = page.url();
    const candEngUrl = engUrl.replace('/employer/engagements/', '/candidate/engagements/');
    await signOut(page);

    // 6. Candidate submits deliverable
    await signIn(page, 'fatuma.hassan@candidate.demo');
    await page.goto(candEngUrl);
    await page.getByPlaceholder('Deliverable title').fill('Draft Audit Matrix v1');
    await page.getByPlaceholder('Describe deliverable work and verification checklist...').fill(
      'Uploaded baseline equipment audit matrix for supervisor verification.',
    );
    await page.getByRole('button', { name: 'Submit Deliverable' }).click();
    await expect(page.getByText('Draft Audit Matrix v1')).toBeVisible();
    await signOut(page);

    // 7. Employer requests revision
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto(engUrl);
    await page.getByPlaceholder('Revision feedback notes (min 5 chars)...').fill(
      'Include equipment serial tag column.',
    );
    await page.getByRole('button', { name: 'Request Revision' }).click();
    await expect(page.getByText('REVISION REQUESTED').first()).toBeVisible();
    await signOut(page);

    // 8. Candidate resubmits
    await signIn(page, 'fatuma.hassan@candidate.demo');
    await page.goto(candEngUrl);
    await page.getByPlaceholder('Deliverable title').fill('Revised Audit Matrix v2');
    await page.getByPlaceholder('Describe deliverable work and verification checklist...').fill(
      'Added equipment serial tags and completed safety checklist.',
    );
    await page.getByRole('button', { name: 'Submit Deliverable' }).click();
    await expect(page.getByText('Revised Audit Matrix v2')).toBeVisible();
    await signOut(page);

    // 9. Employer approves completion and submits review
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto(engUrl);
    await page.getByRole('button', { name: 'Approve Completion' }).click();
    await expect(page.getByText('COMPLETED').first()).toBeVisible();
    await page.getByPlaceholder('Write factual engagement feedback...').fill(
      'Accurate and timely maritime documentation delivery.',
    );
    await page.getByRole('button', { name: 'Submit Review' }).click();
    await expect(page.getByText('Accurate and timely maritime documentation delivery.')).toBeVisible();
    await signOut(page);
  });

  test('Workflow 4: Technical service request -> provider responds -> assign -> update -> authorised resolution', async ({
    page,
  }) => {
    const reqTitle = `E2E Gyrocompass Calibration Check ${Date.now()}`;

    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto('/employer/technical-services');
    await page.getByLabel('Request Title').fill(reqTitle);
    await page.getByLabel('Service Category').selectOption({ index: 1 });
    await page.getByLabel('Equipment / System Type').fill('Marine Gyrocompass Unit');
    await page.getByLabel('Location').fill('Mombasa Harbour');
    await page.getByLabel('Required Expertise').fill('Authorised Navigation Technician');
    await page.getByLabel('Public Coordination Summary').fill(
      'Scheduled calibration verification check during vessel berth window.',
    );
    await page.getByRole('button', { name: 'Create Service Request' }).click();
    await expect(page.getByText(reqTitle)).toBeVisible();
    await page.getByRole('link', { name: reqTitle }).first().click();
    await page.waitForURL(/\/technical-services\/.+/);
    const reqUrl = page.url();
    await signOut(page);

    // Provider responds
    await signIn(page, 'dispatch@oceanworkstech.demo');
    await page.goto(reqUrl);
    await page.getByPlaceholder('Describe authorised capability and inspection approach (min 10 chars)...').fill(
      'Authorised navigation systems engineer available at Mombasa Harbour berth.',
    );
    await page.getByPlaceholder('Estimated timeline (e.g. 2 business days)').fill('1 business day');
    await page.getByRole('button', { name: 'Submit Response' }).click();
    await expect(page.getByText('Provider response submitted.')).toBeVisible();
    await signOut(page);

    // Employer assigns provider
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto(reqUrl);
    await page.getByRole('button', { name: 'Assign Provider' }).first().click();
    await expect(page.getByText('Technical service provider assigned.')).toBeVisible();
    await signOut(page);

    // Provider logs update
    await signIn(page, 'dispatch@oceanworkstech.demo');
    await page.goto(reqUrl);
    await page.getByPlaceholder('Record factual coordination update (min 10 chars)...').fill(
      'Completed heading sensor alignment verification and logged test readings.',
    );
    await page.getByLabel('Mark ready for authorised organisation sign-off').check();
    await page.getByRole('button', { name: 'Log Service Update' }).click();
    await expect(page.getByText('Service update logged.')).toBeVisible();
    await signOut(page);

    // Authorised employer representative confirms outcome
    await signIn(page, 'hr@coastlinemarine.demo');
    await page.goto(reqUrl);
    await page.getByPlaceholder('Document verified resolution outcome (min 15 chars)...').fill(
      'Authorised marine superintendent verified gyrocompass heading readings within tolerance.',
    );
    await page.getByLabel(/I confirm that an authorised representative/i).check();
    await page.getByRole('button', { name: /Confirm Outcome/i }).click();
    await expect(page.getByText('Authorised Resolution Record')).toBeVisible();
    await signOut(page);
  });

  test('Workflow 5: Candidate submits verification -> Admin approves -> Notification & Audit Log recorded', async ({
    page,
  }) => {
    await signIn(page, 'halima.omar@candidate.demo');
    await page.goto('/candidate/skills');
    await page.getByRole('button', { name: 'Submit for Verification' }).first().click();
    await expect(
      page.getByText('Verification evidence submitted for administrator review.'),
    ).toBeVisible();
    await signOut(page);

    await signIn(page, 'admin@marinex.demo');
    await page.goto('/admin/qualifications');
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await expect(page.getByText('Verification approved.')).toBeVisible();

    await page.goto('/admin/audit-logs');
    await expect(page.getByText('VERIFICATION_VERIFIED').first()).toBeVisible();
    await signOut(page);

    await signIn(page, 'halima.omar@candidate.demo');
    await page.goto('/candidate/notifications');
    await expect(page.getByText('Verification VERIFIED').first()).toBeVisible();
  });

  test('Unauthorized route access redirects to login', async ({ page }) => {
    await page.goto('/admin');
    await page.waitForURL('**/login*');
    await expect(page.getByRole('heading', { name: 'Sign in to Marinex' })).toBeVisible();
  });
});

