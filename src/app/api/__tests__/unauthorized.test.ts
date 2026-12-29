import { getServerSession } from 'next-auth/next';

import { DELETE as deleteAccount } from '../account/route';
import { DELETE as deleteAction, PATCH as updateAction } from '../actions/[id]/route';
import { GET as listActions, POST as createAction } from '../actions/route';
import { POST as createUploadUrl } from '../actions/upload-url/route';
import { GET as getAnalytics } from '../analytics/route';
import { PATCH as updateSettings } from '../settings/route';

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
// Empty on purpose: touching the database or storage before the session check fails the test
jest.mock('@/lib/prisma', () => ({ prisma: {} }));
jest.mock('@/lib/r2', () => ({}));

const request = () => new Request('http://localhost/api', { method: 'POST', body: '{}' });
const context = { params: Promise.resolve({ id: 'action-1' }) };

const routes: [string, () => Promise<Response>][] = [
  ['GET /actions', () => listActions()],
  ['POST /actions', () => createAction(request())],
  ['PATCH /actions/:id', () => updateAction(request(), context)],
  ['DELETE /actions/:id', () => deleteAction(request(), context)],
  ['POST /actions/upload-url', () => createUploadUrl(request())],
  ['GET /analytics', () => getAnalytics(request())],
  ['PATCH /settings', () => updateSettings(request())],
  ['DELETE /account', () => deleteAccount()],
];

const sessions = [
  ['no session', null],
  ['no email', { user: { id: 'user-1' } }],
  ['no user ID', { user: { email: 'a@example.com' } }],
] as const;

describe.each(routes)('%s', (_name, call) => {
  it.each(sessions)('returns 401 with %s', async (_label, session) => {
    jest.mocked(getServerSession).mockResolvedValue(session);

    expect((await call()).status).toBe(401);
  });
});
