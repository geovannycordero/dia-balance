import { NextResponse } from 'next/server';

import { createActionSchema } from '@/lib/action-schemas';
import { prisma } from '@/lib/prisma';
import { getViewUrl, isOwnedFoodImageKey } from '@/lib/r2';
import { getSessionUser } from '@/lib/session';

export async function GET() {
  const userId = (await getSessionUser())?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const actions = await prisma.action.findMany({
    where: { userId },
    orderBy: { timestamp: 'desc' },
    take: 200,
  });

  const withImageUrls = await Promise.all(
    actions.map(async (action) =>
      action.foodImageKey
        ? { ...action, foodImageUrl: await getViewUrl(action.foodImageKey) }
        : action,
    ),
  );

  return NextResponse.json(withImageUrls);
}

export async function POST(req: Request) {
  const userId = (await getSessionUser())?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const json = await req.json();

  const parseResult = createActionSchema.safeParse(json);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid payload', issues: parseResult.error.flatten() },
      { status: 400 },
    );
  }

  const data = parseResult.data;

  if ('foodImageKey' in data && data.foodImageKey && !isOwnedFoodImageKey(data.foodImageKey, userId)) {
    return NextResponse.json({ error: 'Invalid foodImageKey' }, { status: 400 });
  }

  const created = await prisma.action.create({
    data: {
      ...data,
      userId,
      timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
    },
  });

  const responseBody = created.foodImageKey
    ? { ...created, foodImageUrl: await getViewUrl(created.foodImageKey) }
    : created;

  return NextResponse.json(responseBody, { status: 201 });
}
