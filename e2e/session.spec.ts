import { test, expect } from '@playwright/test';
import { encode } from 'next-auth/jwt';

test.describe('without a session', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of ['/dashboard', '/dashboard/anything', '/analytics']) {
    test(`${path} goes to sign-in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/auth\/signin$/);
    });
  }

  test('an expired session counts as none', async ({ page, context }) => {
    const value = await encode({
      token: { email: 'e2e@diabalance.local', userId: 'any' },
      secret: process.env.NEXTAUTH_SECRET!,
      maxAge: -60,
    });
    await context.addCookies([
      { name: 'next-auth.session-token', value, domain: 'localhost', path: '/' },
    ]);

    await page.goto('/');
    await expect(page).toHaveURL(/localhost:3000\/$/);
    await page.goto('/analytics');
    await expect(page).toHaveURL(/\/auth\/signin$/);
  });
});

test.describe('mobile menu', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Toggle menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Navigation menu' })).toBeVisible();
  });

  test('opens on the first link, and Escape returns to the button', async ({ page }) => {
    const menu = page.getByRole('dialog', { name: 'Navigation menu' });
    await expect(menu.getByRole('link', { name: 'Dashboard' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeFocused();
  });

  test('closes from its button and from outside', async ({ page }) => {
    const menu = page.getByRole('dialog', { name: 'Navigation menu' });
    await menu.getByRole('button', { name: 'Close menu' }).click();
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: 'Toggle menu' }).click();
    await page.mouse.click(20, 400);
    await expect(menu).toBeHidden();
  });

  test('closes after following a link', async ({ page }) => {
    const menu = page.getByRole('dialog', { name: 'Navigation menu' });
    await menu.getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(menu).toBeHidden();
  });
});
