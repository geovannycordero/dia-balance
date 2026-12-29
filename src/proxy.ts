import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export default async function proxy(request: NextRequest) {
  // Null when the token is missing, invalid or expired
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  // Signed-in users skip the landing page
  if (request.nextUrl.pathname === '/') {
    return token ? NextResponse.redirect(new URL('/dashboard', request.url)) : NextResponse.next();
  }

  return token ? NextResponse.next() : NextResponse.redirect(new URL('/auth/signin', request.url));
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/analytics/:path*'],
};
