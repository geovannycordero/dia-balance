import { getServerSession } from 'next-auth/next';

import { authOptions } from '@/lib/auth';

/** The signed-in user, or null when the session is missing or incomplete. */
export async function getSessionUser(): Promise<{ id: string; email: string } | null> {
  const { id, email } = (await getServerSession(authOptions))?.user ?? {};
  return id && email ? { id, email } : null;
}
