import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const hasOrg = !!req.auth?.user?.organizationId;

  const isAuthPage =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/register");
  const isOnboarding = nextUrl.pathname.startsWith("/onboarding");

  // Auth pages: allow if not logged in, redirect away if logged in
  if (isAuthPage) {
    if (!isLoggedIn) return NextResponse.next();
    if (!hasOrg) return NextResponse.redirect(new URL("/onboarding", nextUrl));
    return NextResponse.redirect(new URL("/products", nextUrl));
  }

  // Onboarding: must be logged in, must not have org yet
  if (isOnboarding) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", nextUrl));
    if (hasOrg) return NextResponse.redirect(new URL("/products", nextUrl));
    return NextResponse.next();
  }

  // Protected routes (dashboard + API): must be logged in with org
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }
  if (!hasOrg) {
    return NextResponse.redirect(new URL("/onboarding", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/login",
    "/register",
    "/onboarding",
    "/products/:path*",
    "/sds/:path*",
    "/api/((?!auth).*)",
  ],
};
