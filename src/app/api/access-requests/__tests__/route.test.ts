import { POST } from '../route';

import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/email', () => ({ sendEmail: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/lib/prisma', () => ({ prisma: { user: { createMany: jest.fn() } } }));

const createMany = prisma.user.createMany as jest.Mock;

const post = (body: unknown, ip: string) =>
  POST(
    new Request('http://localhost/api/access-requests', {
      method: 'POST',
      headers: { 'x-real-ip': ip },
      body: JSON.stringify(body),
    }),
  );

describe('POST /api/access-requests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ADMIN_EMAILS = 'admin@example.com';
  });

  it('creates an inactive user and notifies admins', async () => {
    createMany.mockResolvedValue({ count: 1 });
    const res = await post({ email: ' New@Example.com ', name: '', isActive: true }, '1');

    expect(res.status).toBe(200);
    expect(createMany).toHaveBeenCalledWith({
      data: [{ email: 'new@example.com', name: null, isActive: false }],
      skipDuplicates: true,
    });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('answers identically for an existing address, without notifying again', async () => {
    createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const first = await post({ email: 'a@example.com' }, '2');
    const second = await post({ email: 'a@example.com' }, '2');

    expect(second.status).toBe(first.status);
    expect(await second.json()).toEqual(await first.json());
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid email', async () => {
    expect((await post({ email: 'nope' }, '3')).status).toBe(400);
    expect(createMany).not.toHaveBeenCalled();
  });

  it('rate limits by IP', async () => {
    createMany.mockResolvedValue({ count: 0 });
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post({ email: 'a@example.com' }, '4')).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
