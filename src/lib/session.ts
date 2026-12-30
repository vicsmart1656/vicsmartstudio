import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { isCountryCode } from "./countries";
import { db } from "./db";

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
  await detectCountry(user.id);
  return session;
}

/** Users whose country is already known (or was just set), so each is checked once per server. */
const countryChecked = new Set<string>();

/**
 * Record a client's country the first time we can tell it, from the hosting
 * provider's location header (Vercel or Cloudflare). It's never overwritten,
 * so it stays the country they joined from. Local development has no header.
 */
async function detectCountry(userId: string) {
  if (countryChecked.has(userId)) return;
  const h = await headers();
  const code = (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "").toUpperCase();
  if (!isCountryCode(code)) return;
  try {
    await db.user.updateMany({ where: { id: userId, country: null }, data: { country: code } });
    countryChecked.add(userId);
  } catch (err) {
    console.error("[country]", err);
  }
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
