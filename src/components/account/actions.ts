"use server";

import { createHash, randomInt, randomUUID } from "node:crypto";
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
import { normalizeMeetLink } from "@/lib/calls";
import { authErrorMessage } from "@/lib/auth-errors";
import { db } from "@/lib/db";
import { RATE_MAX, RATE_MIN } from "@/lib/exchange";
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
    country: input.country ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      errors: fieldErrors(parsed.error.issues),
    };
  }
  const { name, country } = parsed.data;
  // Clients' country is detected automatically and can't be changed here.
  await db.user.update({
    where: { id: user.id },
    data: user.role === "ADMIN" ? { name, country } : { name },
  });
  // The studio's name and country appear on public service pages.
  if (user.role === "ADMIN") updateTag(SERVICES_TAG);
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

/* Password change: current password, then a code sent to the account email. */

const PW_CODE_TTL = 10 * 60_000;
const PW_CODE_ATTEMPTS = 5;
const pwCodeId = (userId: string) => `password-change-${userId}`;
const hashCode = (code: string) => createHash("sha256").update(code).digest("base64url");

type PasswordInput = { current: string; next: string; confirm: string };

async function checkPasswordInput(
  session: NonNullable<Awaited<ReturnType<typeof account>>>,
  input: PasswordInput,
): Promise<Result | null> {
  const errors = newPasswordErrors(input.next, input.confirm);
  if (!input.current) errors.current = "Enter your current password.";
  if (Object.keys(errors).length)
    return { ok: false, error: "Check the highlighted fields.", errors };
  if (input.current === input.next) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      errors: { next: "Choose a password different from your current one." },
    };
  }
  if (!(await allow(`pw:${session.user.id}`, 5))) return tooMany;
  try {
    await auth.api.verifyPassword({
      body: { password: input.current },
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
  return null;
}

/** Step 1: check the current password, then email a 6-digit code to confirm the change. */
export async function startPasswordChange(input: PasswordInput): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const problem = await checkPasswordInput(session, input);
  if (problem) return problem;
  if (!(await allow(`pw-code:${session.user.id}`, 3))) return tooMany;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const identifier = pwCodeId(session.user.id);
  await db.$transaction([
    db.verification.deleteMany({ where: { identifier } }),
    db.verification.create({
      data: {
        id: randomUUID(),
        identifier,
        value: `${hashCode(code)}:0`,
        expiresAt: new Date(Date.now() + PW_CODE_TTL),
      },
    }),
  ]);
  await sendEmail({ to: session.user.email, ...emailTemplates.passwordChangeCode(code) });
  return { ok: true, message: `We sent a 6-digit code to ${session.user.email}.` };
}

/** Step 2: the emailed code confirms it; only then is the password changed. */
export async function changePassword(
  input: PasswordInput & { signOutOthers: boolean; code: string },
): Promise<Result> {
  const session = await account();
  if (!session) return signedOut;
  const code = String(input.code ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      errors: { code: "Enter the 6-digit code from the email." },
    };
  }
  const identifier = pwCodeId(session.user.id);
  const row = await db.verification.findFirst({ where: { identifier } });
  const [hash, tries] = (row?.value ?? ":0").split(":");
  if (!row || row.expiresAt < new Date() || Number(tries) >= PW_CODE_ATTEMPTS) {
    if (row) await db.verification.delete({ where: { id: row.id } });
    return {
      ok: false,
      error: "That code has expired. Send a new one.",
      errors: { code: "Code expired." },
    };
  }
  if (hash !== hashCode(code)) {
    await db.verification.update({
      where: { id: row.id },
      data: { value: `${hash}:${Number(tries) + 1}` },
    });
    return {
      ok: false,
      error: "Check the highlighted fields.",
      errors: { code: "That code isn't right." },
    };
  }

  const problem = await checkPasswordInput(session, input);
  if (problem) return problem;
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
    return { ok: false, error: apiError(err) };
  }
  await db.verification.deleteMany({ where: { identifier } });
  void sendEmail({
    to: session.user.email,
    ...emailTemplates.passwordChanged(Boolean(input.signOutOthers)),
  });
  await audit(session.user.id, "auth.password_changed", "User", session.user.id, {
    signedOutOthers: Boolean(input.signOutOthers),
    confirmedByEmail: true,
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

/** Studio: save the Google Meet link used by the call buttons in Messages. */
export async function saveMeetingLink(
  raw: string,
): Promise<
  { ok: true; message: string; value: string } | { ok: false; error: string; errors?: FieldErrors }
> {
  const session = await account();
  if (!session || session.user.role !== "ADMIN") return signedOut as { ok: false; error: string };
  const link = normalizeMeetLink(String(raw ?? ""));
  if (link === null) {
    return {
      ok: false,
      error: "Check the link.",
      errors: {
        meetingUrl: "Paste a Google Meet link, like https://meet.google.com/abc-defg-hij.",
      },
    };
  }
  await db.user.update({ where: { id: session.user.id }, data: { meetingUrl: link || null } });
  await audit(session.user.id, "calls.link_updated", "User", session.user.id, {
    set: Boolean(link),
  });
  refresh();
  return {
    ok: true,
    value: link,
    message: link
      ? "Saved. The call buttons in Messages now open this meeting."
      : "Calls switched off.",
  };
}

/** Studio: naira per US dollar, used to charge USD prices through Paystack (NGN only). */
export async function saveNairaRate(
  raw: string,
): Promise<
  { ok: true; message: string; value: string } | { ok: false; error: string; errors?: FieldErrors }
> {
  const session = await account();
  if (!session || session.user.role !== "ADMIN") return signedOut as { ok: false; error: string };
  const text = String(raw ?? "")
    .trim()
    .replace(/[,\s₦]/g, "");
  const rate = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!(rate >= RATE_MIN && rate <= RATE_MAX)) {
    return {
      ok: false,
      error: "Check the rate.",
      errors: {
        ngnPerUsd: `Enter how many naira make one dollar, as a whole number between ${RATE_MIN.toLocaleString("en-US")} and ${RATE_MAX.toLocaleString("en-US")}.`,
      },
    };
  }
  await db.user.update({
    where: { id: session.user.id },
    data: { ngnPerUsd: rate, ngnRateUpdatedAt: new Date() },
  });
  await audit(session.user.id, "payments.rate_updated", "User", session.user.id, {
    ngnPerUsd: rate,
  });
  refresh();
  return {
    ok: true,
    value: String(rate),
    message: `Saved. New checkouts charge ₦${rate.toLocaleString("en-US")} per $1.`,
  };
}
