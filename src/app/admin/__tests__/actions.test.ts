import { getServerSession } from 'next-auth/next';

import { approveRequest, declineRequest } from '../actions';

import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));
jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/email', () => ({ sendEmail: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  prisma: { user: { findFirst: jest.fn(), update: jest.fn(), deleteMany: jest.fn() } },
}));

const session = getServerSession as jest.Mock;
const form = new FormData();
form.set('id', 'u1');

describe('admin actions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ADMIN_EMAILS = 'admin@example.com';
    session.mockResolvedValue({ user: { email: 'Admin@example.com' } });
    (prisma.user.findFirst as jest.Mock).mockResolvedValue({ id: 'u1', email: 'a@example.com' });
  });

  it.each([
    ['signed out', null, 'admin@example.com'],
    ['non-admin', { user: { email: 'a@example.com' } }, 'admin@example.com'],
    ['no admins configured', { user: { email: '' } }, ''],
  ])('refuses when %s', async (_name, value, admins) => {
    process.env.ADMIN_EMAILS = admins;
    session.mockResolvedValue(value);
    await expect(approveRequest(form)).rejects.toThrow('Forbidden');
    await expect(declineRequest(form)).rejects.toThrow('Forbidden');
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.user.deleteMany).not.toHaveBeenCalled();
  });

  it('activates the user and emails them', async () => {
    await approveRequest(form);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'a@example.com' }));
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { isActive: true },
    });
  });

  it('leaves the request pending if the email fails', async () => {
    (sendEmail as jest.Mock).mockRejectedValueOnce(new Error('down'));
    await expect(approveRequest(form)).rejects.toThrow('down');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('declines only inactive users with no records', async () => {
    await declineRequest(form);
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({
      where: { id: 'u1', isActive: false, actions: { none: {} } },
    });
  });
});
