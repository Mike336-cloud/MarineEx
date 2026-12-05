import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_PREFIXES = [
  '/candidate',
  '/employer',
  '/training-provider',
  '/services',
  '/admin',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (!isProtected) {
    return NextResponse.next();
  }

  const hasAccess = request.cookies.has('marinex_access');
  const hasRefresh = request.cookies.has('marinex_refresh');

  if (!hasAccess && !hasRefresh) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/candidate/:path*',
    '/employer/:path*',
    '/training-provider/:path*',
    '/services/:path*',
    '/admin/:path*',
  ],
};

