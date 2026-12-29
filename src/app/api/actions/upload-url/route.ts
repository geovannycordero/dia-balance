import { NextResponse } from 'next/server';

import { buildFoodImageKey, getUploadUrl } from '@/lib/r2';
import { getSessionUser } from '@/lib/session';

const ALLOWED_CONTENT_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(req: Request) {
  const userId = (await getSessionUser())?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const json = await req.json();
  const contentType = json?.contentType;
  const extension = typeof contentType === 'string' ? ALLOWED_CONTENT_TYPES[contentType] : undefined;

  if (!extension) {
    return NextResponse.json({ error: 'Invalid content type' }, { status: 400 });
  }

  const key = buildFoodImageKey(userId, extension);
  const uploadUrl = await getUploadUrl(key, contentType);

  return NextResponse.json({ uploadUrl, key });
}
