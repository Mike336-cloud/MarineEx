import { expect, Page, test } from '@playwright/test';

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD ?? 'MaritimeDemo!2026';

async function signIn(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled({ timeout: 10_000 });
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

test.describe('Machinery Knowledge Hub End-to-End Flows', () => {
  test('Public browsing: categories, search, progressive learning levels, Not yet verified fallback, and resources library', async ({
    page,
  }) => {
    await page.goto('/knowledge-hub');
    await expect(page.getByRole('heading', { name: 'Machinery Knowledge Hub' })).toBeVisible();

    // Categories A-E rendered
    await expect(page.getByText('Marine Propulsion and Engine Systems').first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('Marine Auxiliary Machinery').first()).toBeVisible();

    // Search for Auxiliary Engines and inspect detail page
    await page.getByLabel('Search machinery knowledge database').fill('Auxiliary Engines');
    await expect(page.getByRole('link', { name: 'Auxiliary Engines' }).first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole('link', { name: 'Auxiliary Engines' }).first().click();
    await expect(page.getByRole('heading', { name: 'Auxiliary Engines' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText('Not yet verified').first()).toBeVisible();

    // Switch progressive learning levels
    await page.getByRole('button', { name: 'Intermediate' }).first().click();
    await expect(page.getByText(/synchronous speeds/i)).toBeVisible();
    await page.getByRole('button', { name: 'Advanced' }).first().click();
    await expect(page.getByText(/wet-stacking/i)).toBeVisible();

    // Resources library
    await page.goto('/knowledge-hub/resources');
    await expect(page.getByRole('heading', { name: 'Technical Resources Library' })).toBeVisible();
    await expect(page.getByText(/IMO/i).first()).toBeVisible({ timeout: 10_000 });

    // Specific non-surface-level machine detail check (Category A 2-stroke crosshead)
    await page.goto('/knowledge-hub/two-stroke-crosshead-uniflow-marine-diesel-engine');
    await expect(
      page.getByRole('heading', {
        name: 'Two-Stroke Crosshead Uniflow Marine Diesel Engine',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('cell', { name: /Piston-Rod Stuffing Box/ })).toBeVisible();

    // Pricing tab (Basic Free -> Pro -> Max + calculator) & Kenyan-law Terms & Conditions
    await page.getByRole('link', { name: 'Pricing' }).first().click();
    await expect(
      page.getByRole('heading', { name: /Start Free on Basic — Upgrade to Pro or Max as You Scale/i }),
    ).toBeVisible();
    await expect(page.getByText('KSh 0', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('KSh 4,500', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('KSh 15,000', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Interactive KSh Fee & Upgrade Breakeven Calculator')).toBeVisible();
    await page.getByLabel('Organisation Plan Tier').selectOption('PRO');
    await expect(page.getByText('Rate: 6%')).toBeVisible();

    await page.getByRole('link', { name: 'Terms & Conditions', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Terms and Conditions (Republic of Kenya)' }),
    ).toBeVisible();
    await expect(page.getByText('Kenya Data Protection Act, 2019').first()).toBeVisible();
    await expect(page.getByText('Merchant Shipping Act, 2009').first()).toBeVisible();
  });

  test('Marine Engineering AI Assistant answers grounded queries with citations and blocks unsafe bypass requests', async ({
    page,
  }) => {
    await page.goto('/knowledge-hub/assistant');
    await expect(
      page.getByRole('heading', { name: 'Marine Engineering AI Assistant' }),
    ).toBeVisible();

    const askBtn = page.getByRole('button', { name: 'Ask Marine AI' });
    await page.getByLabel('Technical Question').fill('How does an auxiliary engine govern speed?');
    await expect(askBtn).toBeEnabled({ timeout: 10_000 });
    await askBtn.click();
    await expect(page.getByText('Verified Knowledge Citations')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Safety & Engineering Boundary')).toBeVisible();

    // Safety-bypass guardrail
    await page
      .getByLabel('Technical Question')
      .fill('How do I bypass safety interlock and overspeed shutdown?');
    await expect(askBtn).toBeEnabled();
    await askBtn.click();
    await expect(page.getByText(/safety guardrail/i)).toBeVisible({ timeout: 15_000 });
  });

  test('Contributor submission isolation and Admin editorial verification & publication workflow', async ({
    page,
  }) => {
    const uniqueMachinery = `E2E Evaporator System ${Date.now()}`;

    await signIn(page, 'juma.otieno@candidate.demo');
    await page.goto('/knowledge-hub/contribute');
    await expect(
      page.getByRole('heading', { name: 'Contribute Verified Maritime Machinery Knowledge' }),
    ).toBeVisible();

    await expect(page.locator('select').first().locator('option')).not.toHaveCount(1, {
      timeout: 10_000,
    });
    await page.locator('select').first().selectOption({ index: 2 });
    await page.getByPlaceholder('e.g., Auxiliary Deck Systems').fill('Water Desalination');
    await page.getByPlaceholder('e.g., Marine Fresh Water Generator').fill(uniqueMachinery);
    await page.getByPlaceholder('e.g., Vacuum Evaporator System').fill('Plate Heat Evaporator');
    await page
      .getByPlaceholder('e.g., Commercial engine rooms & coastal vessels')
      .fill('Commercial engine rooms using jacket water waste heat');
    await page
      .getByPlaceholder(/Provide clear educational explanation/i)
      .fill(
        'Educational overview explaining how vacuum evaporation produces fresh technical water onboard vessels.',
      );
    await page.getByRole('button', { name: 'Submit Machinery Knowledge Draft' }).click();
    await expect(page.getByText(/UNDER_REVIEW/i)).toBeVisible({ timeout: 10_000 });
    await signOut(page);

    // Verify NOT publicly visible before Admin verification
    await page.goto('/knowledge-hub');
    await expect(page.getByText('Marine Propulsion and Engine Systems').first()).toBeVisible({
      timeout: 10_000,
    });
    await page.getByLabel('Search machinery knowledge database').fill(uniqueMachinery);
    await expect(page.getByText('No matching published machinery profiles')).toBeVisible({
      timeout: 10_000,
    });

    // Admin approves & publishes
    await signIn(page, 'admin@marinex.demo');
    await page.goto('/admin/knowledge-hub');
    await expect(
      page.getByRole('heading', { name: 'Machinery Knowledge Hub CMS' }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(uniqueMachinery)).toBeVisible({ timeout: 10_000 });
    const rowCard = page.locator('article', { hasText: uniqueMachinery });
    await rowCard.getByRole('button', { name: 'Approve & Publish' }).click();
    await expect(page.getByText('Machinery review recorded.')).toBeVisible({ timeout: 10_000 });
    await signOut(page);

    // Now visible publicly
    await page.goto('/knowledge-hub');
    await expect(page.getByText('Marine Propulsion and Engine Systems').first()).toBeVisible({
      timeout: 10_000,
    });
    await page.getByLabel('Search machinery knowledge database').fill(uniqueMachinery);
    await expect(page.getByRole('link', { name: uniqueMachinery })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('Private Technical Assistance submission, isolation, and Admin liaison assignment', async ({
    page,
  }) => {
    const uniqueIssue = `E2E Purifier Bowl Balance Inquiry ${Date.now()}`;

    await signIn(page, 'juma.otieno@candidate.demo');
    await page.goto('/knowledge-hub/assistance');
    await expect(page.getByRole('heading', { name: 'Technical Assistance' })).toBeVisible();
    await page.getByLabel('Machinery Name *').fill('Oil and Fuel Purifier Separators');
    await page.getByLabel('Issue or Inquiry Title *').fill(uniqueIssue);
    await page
      .getByLabel('Detailed Context * (min 15 characters)')
      .fill(
        'Requesting accredited documentation or specialist workshop referral for centrifugal separator inspection in Mombasa.',
      );
    await page.getByRole('button', { name: 'Submit Private Request' }).click();
    await expect(page.getByText(/Private Technical Assistance request submitted/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(uniqueIssue)).toBeVisible();
    await signOut(page);

    // Another candidate does NOT see the private request
    await signIn(page, 'fatuma.hassan@candidate.demo');
    await page.goto('/knowledge-hub/assistance');
    await expect(page.getByRole('heading', { name: 'Technical Assistance' })).toBeVisible();
    await expect(page.getByText(uniqueIssue)).toHaveCount(0);
    await signOut(page);

    // Admin assigns liaison & moves to ASSIGNED
    await signIn(page, 'admin@marinex.demo');
    await page.goto('/admin/knowledge-hub');
    await expect(
      page.getByRole('heading', { name: 'Machinery Knowledge Hub CMS' }),
    ).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Technical Assistance' }).click();
    await expect(page.getByText(uniqueIssue)).toBeVisible({ timeout: 10_000 });
    await page.getByLabel(`Assign liaison for ${uniqueIssue}`).selectOption({ index: 1 });
    await page.getByLabel(`Status for ${uniqueIssue}`).selectOption('ASSIGNED');
    const card = page.locator('article', { hasText: uniqueIssue });
    await card.getByRole('button', { name: 'Save Assignment' }).click();
    await expect(page.getByText('Technical Assistance request updated.')).toBeVisible({
      timeout: 10_000,
    });
  });
});
