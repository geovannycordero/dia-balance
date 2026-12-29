import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getAdminEmails } from '@/lib/admin';
import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import { SITE_URL } from '@/lib/site';

const HOUR = 60 * 60 * 1000;

const accessRequestSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  name: z.string().trim().max(100).optional(),
});

export async function POST(req: Request) {
  // x-real-ip is set by Railway's proxy. The global cap holds even if it is missing or spoofed.
  const ip = req.headers.get('x-real-ip') ?? 'unknown';
  if (!rateLimit(`access:${ip}`, 5, HOUR) || !rateLimit('access:all', 50, HOUR)) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
  }

  const parsed = accessRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const { email, name } = parsed.data;
  const { count } = await prisma.user.createMany({
    data: [{ email, name: name || null, isActive: false }],
    skipDuplicates: true,
  });

  const admins = getAdminEmails();
  if (count > 0 && admins.length > 0) {
    // Not awaited, so response time doesn't reveal whether the address was already known
    void sendEmail({
      to: admins,
      subject: 'New Dia Balance access request',
      text: `${name || 'Someone'} (${email}) requested access.\n\nReview it: ${SITE_URL}/admin`,
    }).catch((error) => console.error('Failed to notify admins:', error));
  }

  // Same response for new and existing addresses
  return NextResponse.json({ ok: true });
}
