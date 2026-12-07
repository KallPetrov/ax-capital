import { NextRequest, NextResponse } from 'next/server';

const LANG_COOKIE = 'ax-lang';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // /en/... URLs serve the same pages in English; the language is applied
  // client-side via the ax-lang cookie/localStorage.
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname === '/en' ? '/' : pathname.slice(3);
    const res = NextResponse.rewrite(url);
    res.cookies.set(LANG_COOKIE, 'en', { path: '/', maxAge: 60 * 60 * 24 * 365 });
    return res;
  }

  // Visiting a non-/en URL shouldn't reset an explicit /en choice —
  // the client provider keeps localStorage/cookie as source of truth.
  return NextResponse.next();
}

export const config = {
  matcher: ['/en', '/en/:path*'],
};
