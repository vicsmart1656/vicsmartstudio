import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * Server-side session guards. These are the real authorization boundary
 * (PRD §3.2): the proxy only does a fast cookie check for redirects.
 */

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Signed-in, active client. Admins are sent to their own studio. */
export async function requireClient(returnTo = "/portal/dashboard") {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  const { user } = session;
  if (user.role === "ADMIN") redirect("/admin/dashboard");
  if (user.accountStatus !== "ACTIVE") redirect("/login?error=inactive");
  return session;
}

/**
 * Signed-in admin who has completed a second factor. With 2FA enabled, Better Auth
 * only issues a session after the second factor, so a session implies 2FA passed.
 * An admin without 2FA enrolled is sent to enrol before anything else.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  const { user } = session;
  if (user.role !== "ADMIN") redirect("/portal/dashboard");
  if (!user.twoFactorEnabled) redirect("/admin/2fa/setup");
  return session;
}

/** Validate an in-app return path so `?next=` can't redirect off-site. */
export function safeNext(next: string | null | undefined, fallback: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
