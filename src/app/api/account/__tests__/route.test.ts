import { getServerSession } from 'next-auth/next';

import { DELETE } from '../route';

import { prisma } from '@/lib/prisma';
import { deleteUserObjects } from '@/lib/r2';

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/r2', () => ({ deleteUserObjects: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
    user: { deleteMany: jest.fn() },
    verificationToken: { deleteMany: jest.fn() },
  },
}));

const session = getServerSession as jest.Mock;

describe('DELETE /api/account', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    session.mockResolvedValue({ user: { id: 'u1', email: 'a@example.com' } });
  });

  it('requires a session', async () => {
    session.mockResolvedValue(null);
    expect((await DELETE()).status).toBe(401);
    expect(deleteUserObjects).not.toHaveBeenCalled();
  });

  it('deletes photos and only the signed-in user', async () => {
    expect((await DELETE()).status).toBe(200);
    expect(deleteUserObjects).toHaveBeenCalledWith('u1');
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });

  it('keeps the account when photo deletion fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    (deleteUserObjects as jest.Mock).mockRejectedValueOnce(new Error('R2 down'));
    expect((await DELETE()).status).toBe(500);
    expect(prisma.user.deleteMany).not.toHaveBeenCalled();
  });
});
