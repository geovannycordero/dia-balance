import CredentialsProvider from 'next-auth/providers/credentials';

import type { NextAuthOptions } from 'next-auth';

import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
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
    async signIn({ user }) {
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
    error: '/auth/error',
  },
  debug: process.env.NODE_ENV === 'development' || process.env.NEXTAUTH_DEBUG === 'true',
};
