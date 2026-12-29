import { redirect } from 'next/navigation';

import { SettingsClient } from '@/app/settings/SettingsClient';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { getUserPreferences } from '@/lib/user-preferences';

export default async function SettingsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/auth/signin');

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      name: true,
      preferences: true,
    },
  });

  if (!user) {
    redirect('/auth/signin');
  }

  const preferences = getUserPreferences(user);

  return (
    <SettingsClient
      initialName={user.name ?? ''}
      initialEmail={user.email}
      initialPreferences={preferences}
    />
  );
}
