import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const protectedMatchers = [
  "/dashboard",
  "/bookings",
  "/leaderboard/submit",
  "/scorecards/new",
  "/admin",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const shouldProtect = protectedMatchers.some((path) => pathname.startsWith(path));

  if (!shouldProtect) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/bookings/:path*",
    "/leaderboard/:path*",
    "/scorecards/:path*",
    "/admin/:path*",
  ],
};
