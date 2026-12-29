'use server';

import { revalidatePath } from 'next/cache';

import { isAdmin } from '@/lib/admin';
import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { SITE_URL } from '@/lib/site';

export async function approveRequest(formData: FormData) {
  if (!(await isAdmin())) throw new Error('Forbidden');

  const user = await prisma.user.findFirst({
    where: { id: String(formData.get('id')), isActive: false },
    select: { id: true, email: true },
  });

  if (user) {
    // Email first: if it fails the request stays pending and can be approved again
    await sendEmail({
      to: user.email,
      subject: 'Your Dia Balance access is approved',
      text: `You can now sign in with this email address:\n\n${SITE_URL}/auth/signin`,
    });
    await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });
  }

  revalidatePath('/admin');
}

export async function declineRequest(formData: FormData) {
  if (!(await isAdmin())) throw new Error('Forbidden');

  // `actions: none` keeps a deactivated user's health records from ever being deleted here
  await prisma.user.deleteMany({
    where: { id: String(formData.get('id')), isActive: false, actions: { none: {} } },
  });

  revalidatePath('/admin');
}
