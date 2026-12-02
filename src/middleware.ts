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

  const sessionToken = request.cookies.get("olea_session")?.value;
  if (!sessionToken) {
    const loginUrl = new URL("/giris", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    loginUrl.searchParams.set("reason", "auth_required");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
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
