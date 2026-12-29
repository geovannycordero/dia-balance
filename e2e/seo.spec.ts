import { expect, test } from '@playwright/test';

// The suite is signed in by default; search engines are not
test.use({ storageState: { cookies: [], origins: [] } });

test('every sitemap page is indexable with unique metadata', async ({ request, page }) => {
  test.setTimeout(90_000);
  const xml = await (await request.get('/sitemap.xml')).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(urls.length).toBeGreaterThan(0);

  const seen = new Set<string>();
  for (const url of urls) {
    const res = await page.goto(new URL(url).pathname);
    expect(res?.status(), url).toBe(200);
    expect(res?.request().redirectedFrom(), url).toBeNull();

    const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
    expect(new URL(canonical!).href).toBe(new URL(url).href);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);

    for (const value of [
      await page.title(),
      await page.locator('meta[name=description]').getAttribute('content'),
    ]) {
      expect(value).toBeTruthy();
      expect(seen.has(value!), `duplicate: ${value}`).toBe(false);
      seen.add(value!);
    }
  }
});

test('crawl rules', async ({ request, page }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('/sitemap.xml');
  expect(robots).not.toContain('Disallow: /auth');

  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/auth\/signin/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  expect((await request.get('/does-not-exist')).status()).toBe(404);
});

test('home page links to a working access request form', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Request access' }).click();
  await page.getByLabel('Email').fill(`e2e-${Date.now()}@diabalance.local`);
  await page.getByRole('main').getByRole('button', { name: 'Request access' }).click();
  await expect(page.getByText('Request received')).toBeVisible();
});

test('unapproved users see why sign-in failed', async ({ page }) => {
  await page.goto('/auth/error?error=AccessDenied');
  await expect(page.getByText('not approved yet')).toBeVisible();
});

test.describe('signed in', () => {
  test.use({ storageState: 'e2e/.auth/user.json' });

  test('home page goes to the dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
