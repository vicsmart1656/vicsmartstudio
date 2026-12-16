import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic redirect only: is there a session cookie at all?
 * Real authorization (role, 2FA, account status) runs server-side in
 * requireClient()/requireAdmin() on every protected page and action.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.has(pathname)) return NextResponse.next();
  if (getSessionCookie(request)) return NextResponse.next();

  if (pathname.startsWith("/admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

/** Admin sign-in steps that must work before a full session exists. */
const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/admin/2fa"]);

export const config = {
  matcher: ["/portal/:path*", "/admin", "/admin/:path*"],
};
