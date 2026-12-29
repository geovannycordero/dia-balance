import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { test, expect, type Page } from '@playwright/test';

const EMAIL = 'e2e@diabalance.local';
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function codes(identifier: string): Promise<string[]> {
  const tokens = await prisma.verificationToken.findMany({ where: { identifier } });
  return tokens.map((t) => t.token).filter((token) => /^\d{6}$/.test(token));
}

/** The code is sent after the response, so it may take a moment to appear. */
async function newCode(previous?: string): Promise<string> {
  let code = '';
  await expect
    .poll(async () => {
      code = (await codes(EMAIL)).find((token) => token !== previous) ?? '';
      return code;
    })
    .not.toBe('');
  return code;
}

async function requestCode(page: Page, email: string) {
  await page.goto('/auth/signin');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await expect(
    page.getByText('If this email is approved, a 6-digit code is on its way.'),
  ).toBeVisible();
}

async function enterCode(page: Page, code: string) {
  await page.getByLabel('Verification code').fill(code);
  await page.getByRole('button', { name: 'Verify code' }).click();
}

test.use({ storageState: { cookies: [], origins: [] } });
test.beforeEach(() => prisma.verificationToken.deleteMany({ where: { identifier: EMAIL } }));
test.afterAll(() => prisma.$disconnect());

test('signs in with the code, which works only once', async ({ page }) => {
  await requestCode(page, EMAIL);
  await enterCode(page, await newCode());

  await expect(page).toHaveURL(/\/dashboard$/);
  expect(await codes(EMAIL)).toEqual([]);
});

test('an unknown email looks the same but gets no code', async ({ page }) => {
  await requestCode(page, 'nobody@diabalance.local');
  await page.waitForTimeout(1000);

  expect(await codes('nobody@diabalance.local')).toEqual([]);
});

test('three wrong codes block the form until a new code is requested', async ({ page }) => {
  await requestCode(page, EMAIL);
  const first = await newCode();
  const wrong = first === '000000' ? '000001' : '000000';

  for (const message of [
    '2 attempts remaining.',
    '1 attempts remaining.',
    'Too many failed attempts',
  ]) {
    await enterCode(page, wrong);
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByText('Invalid or expired code. Please try again.')).toBeVisible();
  }
  await expect(page.getByLabel('Verification code')).toBeDisabled();

  await page.getByRole('button', { name: 'Resend code' }).click();
  await expect(
    page.getByText('If this email is approved, a new code is on its way.'),
  ).toBeVisible();
  await enterCode(page, await newCode(first));
  await expect(page).toHaveURL(/\/dashboard$/);
});
