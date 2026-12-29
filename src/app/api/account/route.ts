import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { deleteUserObjects } from '@/lib/r2';
import { getSessionUser } from '@/lib/session';

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Photos first: if this fails the account survives and the user can retry
    await deleteUserObjects(user.id);
    // Actions, accounts and sessions are removed by cascade
    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { identifier: user.email.toLowerCase() },
      }),
      prisma.user.deleteMany({ where: { id: user.id } }),
    ]);
  } catch (error) {
    console.error('Account deletion failed:', error);
    return NextResponse.json({ error: 'Could not delete your account.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
