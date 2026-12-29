import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    verificationToken: { findFirst: jest.fn(), delete: jest.fn() },
  },
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const signIn = authOptions.callbacks!.signIn as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const authorize = (authOptions.providers[0] as any).options.authorize;

describe('authOptions', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([null, { isActive: false }])('blocks the actual sign-in for %p', async (user) => {
    db.user.findUnique.mockResolvedValue(user);
    await expect(signIn({ user: { email: 'x@example.com' } })).resolves.toBe(false);
  });

  it.each([null, { isActive: false }])('rejects a correct code for %p', async (user) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    db.verificationToken.findFirst.mockResolvedValue({ token: '123456' });
    db.user.findUnique.mockResolvedValue(user);

    await expect(authorize({ email: 'x@example.com', code: '123456' })).resolves.toBeNull();
    expect(db.verificationToken.delete).not.toHaveBeenCalled();
  });

  it('stops checking codes after 10 attempts', async () => {
    db.verificationToken.findFirst.mockResolvedValue(null);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    for (let i = 0; i < 12; i++) await authorize({ email: 'v@example.com', code: '000000' });
    expect(db.verificationToken.findFirst).toHaveBeenCalledTimes(10);
  });
});
