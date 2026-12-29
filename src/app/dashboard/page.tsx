import { redirect } from 'next/navigation';

import { DashboardClient } from '@/app/dashboard/DashboardClient';
import { prisma } from '@/lib/prisma';
import { getViewUrl } from '@/lib/r2';
import { getSessionUser } from '@/lib/session';
import { getUserPreferences } from '@/lib/user-preferences';

export default async function DashboardPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/auth/signin');

  // Calculate 24 hours ago in UTC
  const twentyFourHoursAgo = new Date();
  twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

  const [actions, user] = await Promise.all([
    prisma.action.findMany({
      where: {
        userId: sessionUser.id,
        timestamp: {
          gte: twentyFourHoursAgo.toISOString(),
        },
      },
      orderBy: { timestamp: 'desc' },
    }),
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { preferences: true, name: true, email: true },
    }),
  ]);

  const preferences = getUserPreferences(user ?? { preferences: null });
  const userName = user?.name || sessionUser.email;

  const actionsWithImageUrls = await Promise.all(
    actions.map(async (action) =>
      action.foodImageKey
        ? { ...action, foodImageUrl: await getViewUrl(action.foodImageKey) }
        : action,
    ),
  );

  return (
    <DashboardClient
      initialActions={actionsWithImageUrls}
      userName={userName}
      userPreferences={preferences}
    />
  );
}
