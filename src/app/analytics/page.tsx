import { redirect } from 'next/navigation';

import { AnalyticsClient } from '@/app/analytics/AnalyticsClient';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { getUserPreferences } from '@/lib/user-preferences';

export default async function AnalyticsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/auth/signin');

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { preferences: true },
  });

  const preferences = getUserPreferences(user ?? { preferences: null });

  return <AnalyticsClient userPreferences={preferences} />;
}
