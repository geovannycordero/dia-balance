import type { EmailConfig } from 'next-auth/providers/email';

import { authOptions } from '@/lib/auth';
import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/email', () => ({ sendEmail: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    verificationToken: { create: jest.fn(), findFirst: jest.fn(), delete: jest.fn() },
  },
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const signIn = authOptions.callbacks!.signIn as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const provider = (id: string) => authOptions.providers.find((p) => p.id === id) as any;
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function requestCode(identifier: string) {
  const { options } = provider('email') as { options: EmailConfig };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await options.sendVerificationRequest({ identifier } as any);
  await flush();
}

describe('authOptions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('accepts code requests for any address without looking it up', async () => {
    await expect(
      signIn({ user: { email: 'x@example.com' }, email: { verificationRequest: true } }),
    ).resolves.toBe(true);
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it.each([null, { isActive: false }])('blocks the actual sign-in for %p', async (user) => {
    db.user.findUnique.mockResolvedValue(user);
    await expect(signIn({ user: { email: 'x@example.com' } })).resolves.toBe(false);
  });

  it('sends codes only to active users', async () => {
    db.user.findUnique.mockResolvedValue({ isActive: false });
    await requestCode('pending@example.com');
    expect(sendEmail).not.toHaveBeenCalled();

    db.user.findUnique.mockResolvedValue({ isActive: true });
    await requestCode('active@example.com');
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('stops checking codes after 10 attempts', async () => {
    db.verificationToken.findFirst.mockResolvedValue(null);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { options } = provider('email-code') ?? {};
    const authorize = (options ?? authOptions.providers[1].options).authorize;
    for (let i = 0; i < 12; i++) await authorize({ email: 'v@example.com', code: '000000' });
    expect(db.verificationToken.findFirst).toHaveBeenCalledTimes(10);
  });
});
