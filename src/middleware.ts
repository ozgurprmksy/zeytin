import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PATHS = [
  "/odeme",
  "/hesabim",
  "/panel",
  "/yonetim",
  "/kargo-takip",
  "/tadik-danismani",
];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isProtected = PROTECTED_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  // Never poison Next.js Client Router prefetch cache with a 307 redirect when a guest
  // views the homepage before signing in. Every protected page also enforces auth on mount
  // and all backing API routes verify the PostgreSQL session cookie server-side.
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";

  const sessionToken = request.cookies.get("ata_session")?.value;

  if (!sessionToken) {
    if (isPrefetch) {
      const res = NextResponse.next();
      res.headers.set("Cache-Control", "private, no-store, max-age=0");
      res.headers.set("Vary", "Cookie, RSC, Next-Router-Prefetch, Next-Router-State-Tree");
      return res;
    }

    const loginUrl = new URL("/giris", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    loginUrl.searchParams.set("reason", "auth_required");
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, max-age=0, must-revalidate"
    );
    redirectRes.headers.set(
      "Vary",
      "Cookie, RSC, Next-Router-Prefetch, Next-Router-State-Tree"
    );
    return redirectRes;
  }

  const nextRes = NextResponse.next();
  nextRes.headers.set("Cache-Control", "private, no-store, max-age=0");
  nextRes.headers.set("Vary", "Cookie, RSC, Next-Router-Prefetch, Next-Router-State-Tree");
  return nextRes;
}

export const config = {
  matcher: [
    "/odeme/:path*",
    "/hesabim/:path*",
    "/panel/:path*",
    "/yonetim/:path*",
    "/kargo-takip/:path*",
    "/tadik-danismani/:path*",
  ],
};
