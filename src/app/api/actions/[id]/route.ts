import { NextResponse } from 'next/server';

import { updateActionSchema } from '@/lib/action-schemas';
import { prisma } from '@/lib/prisma';
import { deleteObject, getViewUrl, isOwnedFoodImageKey } from '@/lib/r2';
import { getSessionUser } from '@/lib/session';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(req: Request, { params }: RouteParams) {
  const userId = (await getSessionUser())?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const json = await req.json();
  const parseResult = updateActionSchema.safeParse(json);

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

  const existing = await prisma.action.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // An action's type never changes. Fields left out of the request keep their value.
  const { type: _type, timestamp, ...fields } = data;
  const updated = await prisma.action.update({
    where: { id },
    data: { ...fields, ...(timestamp && { timestamp: new Date(timestamp) }) },
  });

  if (existing.foodImageKey && existing.foodImageKey !== updated.foodImageKey) {
    await deleteObject(existing.foodImageKey);
  }

  const responseBody = updated.foodImageKey
    ? { ...updated, foodImageUrl: await getViewUrl(updated.foodImageKey) }
    : updated;

  return NextResponse.json(responseBody);
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const userId = (await getSessionUser())?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.action.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await prisma.action.delete({
    where: { id },
  });

  if (existing.foodImageKey) {
    await deleteObject(existing.foodImageKey);
  }

  return NextResponse.json({ success: true });
}
