import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteUserObjects } from '@/lib/r2';

export async function DELETE() {
  const session = await getServerSession(authOptions);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userId = (session?.user as any)?.id as string | undefined;
  if (!session?.user?.email || !userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Photos first: if this fails the account survives and the user can retry
    await deleteUserObjects(userId);
    // Actions, accounts and sessions are removed by cascade
    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { identifier: session.user.email.toLowerCase() },
      }),
      prisma.user.deleteMany({ where: { id: userId } }),
    ]);
  } catch (error) {
    console.error('Account deletion failed:', error);
    return NextResponse.json({ error: 'Could not delete your account.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
