import { POST } from '../route';

import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/email', () => ({ sendEmail: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  prisma: { user: { findUnique: jest.fn() }, verificationToken: { create: jest.fn() } },
}));

const findUser = prisma.user.findUnique as jest.Mock;
const mockSendEmail = sendEmail as jest.Mock;
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function request(body: unknown) {
  const res = await POST(
    new Request('http://localhost/api/sign-in-code', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
  return { status: res.status, body: await res.json() };
}

const accepted = { status: 200, body: { ok: true } };

beforeEach(() => {
  jest.clearAllMocks();
  mockSendEmail.mockResolvedValue(undefined);
});

it.each([
  ['active', { isActive: true }, 1],
  ['inactive', { isActive: false }, 0],
  ['unknown', null, 0],
])('answers the same for an %s user, and sends a code only if active', async (name, user, sent) => {
  findUser.mockResolvedValue(user);

  expect(await request({ email: ` ${name.toUpperCase()}@example.com ` })).toEqual(accepted);
  await flush();
  expect(findUser).toHaveBeenCalledWith(
    expect.objectContaining({ where: { email: `${name}@example.com` } }),
  );
  expect(mockSendEmail).toHaveBeenCalledTimes(sent);
});

it('does not wait for the database or the email', async () => {
  findUser.mockReturnValue(new Promise(() => {}));
  expect(await request({ email: 'slow-db@example.com' })).toEqual(accepted);

  findUser.mockResolvedValue({ isActive: true });
  mockSendEmail.mockReturnValue(new Promise(() => {}));
  expect(await request({ email: 'slow-email@example.com' })).toEqual(accepted);
});

it('answers the same when sending fails', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  findUser.mockRejectedValue(new Error('database down'));

  expect(await request({ email: 'fails@example.com' })).toEqual(accepted);
  await flush();
  expect(consoleError).toHaveBeenCalledTimes(1);
});

it('stops sending after 5 requests, without saying so', async () => {
  findUser.mockResolvedValue({ isActive: true });
  for (let i = 0; i < 7; i++) {
    expect(await request({ email: 'limited@example.com' })).toEqual(accepted);
  }
  await flush();

  expect(mockSendEmail).toHaveBeenCalledTimes(5);
});

it.each(['not json', {}, { email: 'nope' }, { email: 5 }])('rejects %p', async (body) => {
  expect((await request(body)).status).toBe(400);
  expect(findUser).not.toHaveBeenCalled();
});
