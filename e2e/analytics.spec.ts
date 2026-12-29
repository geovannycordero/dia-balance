import { readFile } from 'fs/promises';

import { test, expect } from '@playwright/test';

test.describe('Analytics page', () => {
  test.setTimeout(45_000);
  test.beforeEach(async ({ page }) => {
    await page.goto('/analytics');
    // Wait for either the data to render or the empty-state message
    await page
      .locator('[data-testid="time-in-ranges"]')
      .or(page.getByText('Not enough data yet to surface'))
      .waitFor({ timeout: 15_000 });
  });

  test('page loads with correct title', async ({ page }) => {
    await expect(page.getByText('Analytics & insights')).toBeVisible();
    await expect(page.getByText('Dia Balance')).toBeVisible();
  });

  test('glucose overview section is visible', async ({ page }) => {
    // Switch to Last 14 days which has seeded data
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="time-in-ranges"]').waitFor({ timeout: 15_000 });

    await expect(page.getByText('Time in Ranges')).toBeVisible();
    await expect(page.getByText('Glucose Statistics')).toBeVisible();
  });

  test('time in ranges shows 5 zones', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="time-in-ranges"]').waitFor({ timeout: 15_000 });

    const tir = page.locator('[data-testid="time-in-ranges"]');
    await expect(tir.getByText('Very High', { exact: true })).toBeVisible();
    await expect(tir.getByText('High', { exact: true })).toBeVisible();
    await expect(tir.getByText('Target Range', { exact: true })).toBeVisible();
    await expect(tir.getByText('Low', { exact: true })).toBeVisible();
    await expect(tir.getByText('Very Low', { exact: true })).toBeVisible();
  });

  test('glucose stats panel shows key metrics', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="glucose-stats"]').waitFor({ timeout: 15_000 });

    const stats = page.locator('[data-testid="glucose-stats"]');
    await expect(stats.getByText('Average Glucose', { exact: true })).toBeVisible();
    await expect(
      stats.getByText('Glucose Management Indicator (GMI)', { exact: true }),
    ).toBeVisible();
    await expect(stats.getByText('Glucose Variability (%CV)', { exact: true })).toBeVisible();
  });

  test('AGP chart is visible', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="agp-chart"]').waitFor({ timeout: 15_000 });

    await expect(page.locator('[data-testid="agp-chart"]')).toBeVisible();
    await expect(page.getByText('Ambulatory Glucose Profile (AGP)')).toBeVisible();
  });

  test('glucose patterns chart is visible', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="glucose-patterns"]').waitFor({ timeout: 15_000 });

    await expect(page.locator('[data-testid="glucose-patterns"]')).toBeVisible();
    // 14 days x 4 seeded readings
    await expect(
      page.locator('[data-testid="glucose-patterns"] .recharts-scatter-symbol'),
    ).toHaveCount(56);
    await expect(page.getByText('Glucose Patterns')).toBeVisible();
  });

  test('insulin vs glucose chart draws every dose and reading', async ({ page }) => {
    await page.selectOption('select', '14d');
    // 14 seeded doses + 14 days x 4 readings
    await expect(page.getByTestId('insulin-vs-glucose').locator('.recharts-line-dot')).toHaveCount(
      70,
      { timeout: 15_000 },
    );
  });

  test('blood pressure vs glucose chart draws every reading', async ({ page }) => {
    await page.selectOption('select', '14d');
    // 14 seeded blood pressure readings + 14 days x 4 glucose readings
    await expect(page.getByTestId('bp-vs-glucose').locator('.recharts-line-dot')).toHaveCount(70, {
      timeout: 15_000,
    });
  });

  test('line charts draw every series', async ({ page }) => {
    await page.selectOption('select', '14d');
    const lines = (title: string) =>
      page
        .locator('section', { has: page.getByRole('heading', { name: title, exact: true }) })
        .last()
        .locator('.recharts-line-curve');

    await expect(lines('Daily glucose summary')).toHaveCount(3, { timeout: 15_000 });
    await expect(lines('Sleep & glucose stability')).toHaveCount(2);
    await expect(lines('Weight trend')).toHaveCount(1);
    // Two readings plus two reference lines
    await expect(lines('Blood pressure trend')).toHaveCount(4);
    await expect(lines('Daily blood pressure summary')).toHaveCount(6);
  });

  test('insulin vs carbs section is visible', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="insulin-vs-carbs"]').waitFor({ timeout: 15_000 });

    const section = page.locator('[data-testid="insulin-vs-carbs"]');
    await expect(section.getByText('Insulin vs carbs')).toBeVisible();
    await expect(section.getByText('Carbs & insulin over time')).toBeVisible();
    await expect(section.getByText(/Total carbs in this period:/)).toBeVisible();
  });

  test('date range preset changes data', async ({ page }) => {
    // Switch preset and confirm page updates (loading indicator appears then disappears)
    await page.selectOption('select', '30d');
    // Loading skeleton may appear
    await page
      .locator('[data-testid="time-in-ranges"]')
      .or(page.getByText('Not enough data yet to surface'))
      .waitFor({ timeout: 15_000 });
    // Page should still render without error
    await expect(page.getByText('Analytics & insights')).toBeVisible();
  });

  test('CSV download button is enabled when data is loaded', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="time-in-ranges"]').waitFor({ timeout: 15_000 });

    const csvBtn = page.getByRole('button', { name: 'CSV' });
    await expect(csvBtn).toBeEnabled();
  });

  test('PDF download button is enabled when data is loaded', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.locator('[data-testid="time-in-ranges"]').waitFor({ timeout: 15_000 });

    const pdfBtn = page.getByRole('button', { name: 'PDF' });
    await expect(pdfBtn).toBeEnabled();
  });

  test('PDF contains the AGP chart', async ({ page }) => {
    await page.selectOption('select', '14d');
    await page.getByTestId('agp-chart').locator('svg').waitFor({ timeout: 15_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF' }).click(),
    ]);
    const pdf = await readFile(await download.path(), 'latin1');
    expect(pdf.includes('AMBULATORY GLUCOSE PROFILE')).toBe(true);
    expect(pdf.includes('/Subtype /Image')).toBe(true);
  });
});
