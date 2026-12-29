import { NextResponse } from 'next/server';
import { z } from 'zod';

import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import { issueVerificationCode } from '@/lib/verification-code';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});

async function sendSignInCode(email: string): Promise<void> {
  if (!rateLimit(`code-request:${email}`, 5, FIFTEEN_MINUTES)) return;

  const user = await prisma.user.findUnique({ where: { email }, select: { isActive: true } });
  if (!user?.isActive) return;

  const code = await issueVerificationCode(email);
  const appName = process.env.APP_NAME || 'Dia Balance';

  await sendEmail({
    to: email,
    subject: `Your verification code for ${appName}`,
    html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #111827; text-align: center; margin-bottom: 24px;">${appName}</h2>
        <p>Your login verification code is:</p>
        <div style="background-color: #F3F4F6; padding: 16px; text-align: center; margin: 16px 0; border-radius: 8px;">
          <span style="font-size: 32px; font-weight: 600; letter-spacing: 0.3em; color: #2563EB;">${code}</span>
        </div>
        <p style="font-size: 14px; color: #4B5563;">This code will expire in 10 minutes.</p>
        <p style="font-size: 14px; color: #6B7280;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `,
    text: `Your verification code is: ${code}\n\nThis code will expire in 10 minutes.`,
  });
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  // Not awaited: neither the response nor its timing may reveal whether an address has an
  // account, because having one here implies something about the person's health.
  void sendSignInCode(parsed.data.email).catch((error) =>
    console.error('Failed to send sign-in code:', error),
  );

  return NextResponse.json({ ok: true });
}
