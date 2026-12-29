import { PrismaAdapter } from '@next-auth/prisma-adapter';
import CredentialsProvider from 'next-auth/providers/credentials';
import EmailProvider from 'next-auth/providers/email';

import type { NextAuthOptions } from 'next-auth';

import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import { issueVerificationCode } from '@/lib/verification-code';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

async function sendSignInCode(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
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

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    EmailProvider({
      server: '',
      from: process.env.EMAIL_FROM,
      // Not awaited: neither the response nor its timing may reveal whether an address has an
      // account, because having one here implies something about the person's health.
      async sendVerificationRequest({ identifier }) {
        void sendSignInCode(identifier).catch((error) =>
          console.error('Failed to send sign-in code:', error),
        );
      },
    }),
    CredentialsProvider({
      id: 'email-code',
      name: 'Email Code',
      credentials: {
        email: { label: 'Email', type: 'email' },
        code: { label: 'Verification Code', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.code) return null;

        const normalizedEmail = credentials.email.trim().toLowerCase();
        if (!rateLimit(`code-attempt:${normalizedEmail}`, 10, FIFTEEN_MINUTES)) return null;

        try {
          const verificationToken = await prisma.verificationToken.findFirst({
            where: {
              identifier: normalizedEmail,
              token: credentials.code,
              expires: {
                gt: new Date(),
              },
            },
          });

          if (!verificationToken) {
            console.error('Invalid or expired verification code for:', normalizedEmail);
            return null;
          }

          const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
            },
          });

          if (!user?.isActive) {
            console.error('User not found or inactive:', normalizedEmail);
            return null;
          }

          await prisma.verificationToken.delete({
            where: { token: verificationToken.token },
          });

          return {
            id: user.id,
            name: user.name,
            email: user.email,
          };
        } catch (error) {
          console.error('Credentials provider error:', error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  cookies: {
    sessionToken: {
      name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
    callbackUrl: {
      name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.callback-url`,
      options: {
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
    csrfToken: {
      name: `${process.env.NODE_ENV === 'production' ? '__Host-' : ''}next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        // Attach user id to token for easier access
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (token as any).userId = (user as any).id;
      }
      return token;
    },
    async session({ session, token }) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (session.user && (token as any).userId) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).id = (token as any).userId;
      }
      return session;
    },
    async signIn({ user, email: emailRequest }) {
      // Requesting a code always "succeeds"; sendSignInCode decides whether to send one.
      if (emailRequest?.verificationRequest) return true;

      const email = user.email?.trim().toLowerCase();
      if (!email) return false;

      const existingUser = await prisma.user.findUnique({
        where: { email },
        select: { isActive: true },
      });

      const isAllowed = existingUser?.isActive ?? false;
      if (!isAllowed) {
        console.error('SignIn: user not found or inactive', email);
      }
      return isAllowed;
    },
  },
  pages: {
    signIn: '/auth/signin',
    verifyRequest: '/auth/verify-request',
    error: '/auth/error',
  },
  debug: process.env.NODE_ENV === 'development' || process.env.NEXTAUTH_DEBUG === 'true',
};
