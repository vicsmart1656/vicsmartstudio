"use server";

import { headers } from "next/headers";
import { refresh, updateTag } from "next/cache";
import { APIError } from "better-auth/api";
import {
  AvatarError,
  fieldErrors,
  profileSchema,
  removeAvatar,
  saveAvatar,
  type FieldErrors,
  type ProfileInput,
} from "@/lib/account";
import { audit, auth } from "@/lib/auth";
import { authErrorMessage } from "@/lib/auth-errors";
import { db } from "@/lib/db";
import { emailTemplates, sendEmail } from "@/lib/email";
import { notifyStudio } from "@/lib/notifications";
import { SERVICES_TAG } from "@/lib/services";
import { getSession } from "@/lib/session";

/*
 * Account actions shared by the client portal and the studio. Each one checks
 * the session itself: these are public endpoints like any server action.
 */

type Result = { ok: true; message?: string } | { ok: false; error: string; errors?: FieldErrors };

const signedOut: Result = { ok: false, error: "Please sign in again." };

/** A usable session: an active client, or an admin who has finished 2FA enrolment. */
async function account() {
  const session = await getSession();
  if (!session) return null;
  const { user } = session;
  if (user.role === "ADMIN" ? !user.twoFactorEnabled : user.accountStatus !== "ACTIVE") return null;
  return session;
}

function apiError(err: unknown, fallback?: string) {
  if (err instanceof APIError) {
    return authErrorMessage(
      { code: err.body?.code, status: err.statusCode, message: err.body?.message },
      fallback,
    );
  }
  console.error("[account]", err);
  return fallback ?? "Something went wrong. Please try again.";
}

/* -------------------------------------------------------------- Profile */

export async function saveProfile(input: ProfileInput): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const { user } = session;
  const parsed = profileSchema.safeParse({
    name: input.name ?? "",
    channelName: input.channelName ?? "",
    channelUrl: input.channelUrl ?? "",
    niche: input.niche ?? "",
    timeZone: input.timeZone ?? "",
    businessName: input.businessName ?? "",
    country: input.country ?? "",
    styleNotes: input.styleNotes ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      errors: fieldErrors(parsed.error.issues),
    };
  }
  const { name, country, ...profile } = parsed.data;
  if (user.role === "ADMIN") {
    await db.user.update({ where: { id: user.id }, data: { name, country } });
    updateTag(SERVICES_TAG); // name and country appear on public service pages
  } else {
    await db.user.update({ where: { id: user.id }, data: { name } });
    await db.clientProfile.upsert({
      where: { userId: user.id },
      update: profile,
      create: { userId: user.id, ...profile },
    });
  }
  refresh();
  return { ok: true, message: "Profile saved." };
}

export async function uploadAvatar(form: FormData): Promise<Result & { image?: string }> {
  const session = await account();
  if (!session) return signedOut;
  const file = form.get("photo");
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo first." };
  try {
    const image = await saveAvatar(session.user.id, new Uint8Array(await file.arrayBuffer()));
    if (session.user.role === "ADMIN") updateTag(SERVICES_TAG);
    refresh();
    return { ok: true, image, message: "Photo updated." };
  } catch (err) {
    if (err instanceof AvatarError) return { ok: false, error: err.message };
    console.error("[avatar]", err);
    return { ok: false, error: "Couldn't save the photo. Please try again." };
  }
}

export async function deleteAvatar(): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  await removeAvatar(session.user.id);
  if (session.user.role === "ADMIN") updateTag(SERVICES_TAG);
  refresh();
  return { ok: true, message: "Photo removed." };
}

/* ---------------------------------------------------------------- Email */

/** Step 1: email a 6-digit code to the new address. */
export async function startEmailChange(newEmail: string): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const email = String(newEmail).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (email === session.user.email) return { ok: false, error: "That's already your email." };
  if (!(await allow(`email:${session.user.id}`, 5))) return tooMany;
  try {
    await auth.api.requestEmailChangeEmailOTP({
      body: { newEmail: email },
      headers: await headers(),
    });
    // Same answer whether or not the address is taken, so accounts can't be probed.
    return { ok: true, message: `We sent a 6-digit code to ${email}.` };
  } catch (err) {
    return { ok: false, error: apiError(err) };
  }
}

/** Step 2: the code from the new inbox confirms the change. */
export async function finishEmailChange(newEmail: string, code: string): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const email = String(newEmail).trim().toLowerCase();
  const otp = String(code).replace(/\D/g, "");
  if (otp.length !== 6) return { ok: false, error: "Enter the 6-digit code." };
  const oldEmail = session.user.email;
  try {
    await auth.api.changeEmailEmailOTP({
      body: { newEmail: email, otp },
      headers: await headers(),
    });
  } catch (err) {
    if (err instanceof APIError && err.body?.message === "Email already in use") {
      return { ok: false, error: "That email is already used by another account." };
    }
    return { ok: false, error: apiError(err) };
  }
  void sendEmail({ to: oldEmail, ...emailTemplates.emailChanged(email) });
  await audit(session.user.id, "auth.email_changed", "User", session.user.id);
  refresh();
  return { ok: true, message: "Email updated." };
}

/* ------------------------------------------------------------- Password */

const tooMany: Result = {
  ok: false,
  error: "Too many attempts. Wait a few minutes, then try again.",
};

/** Small per-user attempt limit (server calls skip Better Auth's HTTP rate limiter). */
const attempts = new Map<string, number[]>();
async function allow(key: string, max: number, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  attempts.set(key, recent);
  return true;
}

export async function changePassword(input: {
  current: string;
  next: string;
  confirm: string;
  signOutOthers: boolean;
}): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const errors = newPasswordErrors(input.next, input.confirm);
  if (!input.current) errors.current = "Enter your current password.";
  if (Object.keys(errors).length)
    return { ok: false, error: "Check the highlighted fields.", errors };
  if (!(await allow(`pw:${session.user.id}`, 5))) return tooMany;

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: input.current,
        newPassword: input.next,
        revokeOtherSessions: Boolean(input.signOutOthers),
      },
      headers: await headers(),
    });
  } catch (err) {
    if (err instanceof APIError && err.body?.code === "INVALID_PASSWORD") {
      return {
        ok: false,
        error: "Check the highlighted fields.",
        errors: { current: "That isn't your current password." },
      };
    }
    return { ok: false, error: apiError(err) };
  }
  void sendEmail({
    to: session.user.email,
    ...emailTemplates.passwordChanged(Boolean(input.signOutOthers)),
  });
  await audit(session.user.id, "auth.password_changed", "User", session.user.id, {
    signedOutOthers: Boolean(input.signOutOthers),
  });
  refresh();
  return { ok: true, message: "Password updated." };
}

/** For accounts created with Google: add a password so email sign-in works too. */
export async function addPassword(input: { next: string; confirm: string }): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const errors = newPasswordErrors(input.next, input.confirm);
  if (Object.keys(errors).length)
    return { ok: false, error: "Check the highlighted fields.", errors };
  try {
    await auth.api.setPassword({ body: { newPassword: input.next }, headers: await headers() });
  } catch (err) {
    return { ok: false, error: apiError(err) };
  }
  void sendEmail({ to: session.user.email, ...emailTemplates.passwordChanged(false) });
  await audit(session.user.id, "auth.password_set", "User", session.user.id);
  refresh();
  return { ok: true, message: "Password added. You can now sign in with your email too." };
}

function newPasswordErrors(next: string, confirm: string) {
  const errors: FieldErrors = {};
  if (!next || next.length < 8) errors.next = "Use at least 8 characters.";
  else if (next.length > 128) errors.next = "Use 128 characters or fewer.";
  if (next !== confirm) errors.confirm = "The passwords don't match.";
  return errors;
}

/* ---------------------------------------------------------- Preferences */

export async function saveEmailPreferences(prefs: {
  orders: boolean;
  messages: boolean;
  offers: boolean;
  marketing: boolean;
}): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  await db.user.update({
    where: { id: session.user.id },
    data: {
      emailOrders: Boolean(prefs.orders),
      emailMessages: Boolean(prefs.messages),
      emailOffers: Boolean(prefs.offers),
      marketingOptIn: Boolean(prefs.marketing),
    },
  });
  refresh();
  return { ok: true, message: "Preferences saved." };
}

/* ------------------------------------------------------------- Sessions */

export async function signOutSession(sessionId: string): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  if (sessionId === session.session.id) return { ok: false, error: "Use Log Out for this device." };
  await db.session.deleteMany({ where: { id: String(sessionId), userId: session.user.id } });
  await audit(session.user.id, "auth.session_revoked", "Session", String(sessionId));
  refresh();
  return { ok: true, message: "Signed out of that device." };
}

export async function signOutOtherSessions(): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const { count } = await db.session.deleteMany({
    where: { userId: session.user.id, NOT: { id: session.session.id } },
  });
  await audit(session.user.id, "auth.sessions_revoked", "User", session.user.id, { count });
  refresh();
  return {
    ok: true,
    message: count
      ? `Signed out of ${count} other device${count === 1 ? "" : "s"}.`
      : "No other devices were signed in.",
  };
}

/* ------------------------------------------------------------- Deletion */

/** Clients ask; the studio confirms and handles open orders and records by hand. */
export async function requestAccountDeletion(reason: string): Promise<Result> {
  const session = await account();
  if (!session || session.user.role !== "CLIENT") return signedOut;
  const { user } = session;
  const note = String(reason ?? "")
    .trim()
    .slice(0, 1000);
  const updated = await db.user.updateMany({
    where: { id: user.id, deletionRequestedAt: null },
    data: { deletionRequestedAt: new Date() },
  });
  if (updated.count === 0) return { ok: true, message: "Your request is already with the studio." };
  await audit(user.id, "account.deletion_requested", "User", user.id, { hasReason: Boolean(note) });
  await notifyStudio({
    type: "account.deletion_requested",
    title: `${user.name} asked to delete their account`,
    body: note || "No reason given.",
    href: `/admin/messages/${user.id}`,
    email: {
      subject: `Account deletion request from ${user.name}`,
      text: `${user.name} (${user.email}) asked for their VicSmart account to be deleted.\n\nReason: ${note || "none given"}\n\nCheck for open orders, then reply in their thread.`,
    },
  });
  refresh();
  return { ok: true, message: "Request sent. Victor will be in touch before anything is deleted." };
}

export async function cancelAccountDeletion(): Promise<Result> {
  const session = await account();
  if (!session || session.user.role !== "CLIENT") return signedOut;
  const { user } = session;
  const updated = await db.user.updateMany({
    where: { id: user.id, NOT: { deletionRequestedAt: null } },
    data: { deletionRequestedAt: null },
  });
  if (updated.count) {
    await audit(user.id, "account.deletion_cancelled", "User", user.id);
    await notifyStudio({
      type: "account.deletion_cancelled",
      title: `${user.name} cancelled their deletion request`,
      href: `/admin/messages/${user.id}`,
    });
  }
  refresh();
  return { ok: true, message: "Request cancelled. Your account stays as it is." };
}

/* ------------------------------------------------------- Admin: 2FA codes */

/** New set of 2FA backup codes (the old ones stop working). Shown once. */
export async function regenerateBackupCodes(
  password: string,
): Promise<{ ok: true; codes: string[] } | { ok: false; error: string }> {
  const session = await account();
  if (!session || session.user.role !== "ADMIN") return signedOut as { ok: false; error: string };
  if (!password) return { ok: false, error: "Enter your password." };
  if (!(await allow(`codes:${session.user.id}`, 5))) return tooMany as { ok: false; error: string };
  try {
    const res = await auth.api.generateBackupCodes({
      body: { password },
      headers: await headers(),
    });
    await audit(session.user.id, "auth.backup_codes_regenerated", "User", session.user.id);
    void sendEmail({ to: session.user.email, ...emailTemplates.backupCodesRegenerated() });
    return { ok: true, codes: res.backupCodes };
  } catch (err) {
    if (err instanceof APIError && err.body?.code === "INVALID_PASSWORD") {
      return { ok: false, error: "That password isn't right." };
    }
    return { ok: false, error: apiError(err) };
  }
}
