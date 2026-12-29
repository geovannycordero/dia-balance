import { test, expect, type Page } from '@playwright/test';

const setAgpChart = async (page: Page, shown: boolean) => {
  await page.goto('/settings');
  await page.getByLabel('Ambulatory Glucose Profile (AGP)').setChecked(shown);
  await page.getByRole('button', { name: 'Save Settings' }).click();
  await expect(page.getByText('Settings saved successfully')).toBeVisible();
};

test('a chart turned off in settings is hidden on the analytics page', async ({ page }) => {
  try {
    await setAgpChart(page, false);
    await page.goto('/analytics');
    await page.selectOption('select', '14d');
    await expect(page.getByTestId('glucose-patterns')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('agp-chart')).toHaveCount(0);
  } finally {
    // The other tests share this user and expect every chart
    await setAgpChart(page, true);
  }
});
