import { getServerSession } from 'next-auth/next';

import { getSessionUser } from '../session';

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));

describe('getSessionUser', () => {
  it('returns the ID and email', async () => {
    jest.mocked(getServerSession).mockResolvedValue({
      user: { id: 'user-1', email: 'a@example.com', name: 'Ana' },
    });

    expect(await getSessionUser()).toEqual({ id: 'user-1', email: 'a@example.com' });
  });

  it.each([null, {}, { user: { id: 'user-1' } }, { user: { email: 'a@example.com' } }])(
    'returns null for %j',
    async (session) => {
      jest.mocked(getServerSession).mockResolvedValue(session);

      expect(await getSessionUser()).toBeNull();
    },
  );
});
