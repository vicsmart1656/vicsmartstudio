import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { twoFactor } from "better-auth/plugins/two-factor";
import { db } from "./db";
import { emailTemplates, sendEmail } from "./email";

/** Current Terms/Privacy version recorded at signup (PRD §6.1). Bump when the policies change. */
export const TERMS_VERSION = "2026-12-draft";

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "VicSmart",
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true, // PENDING_VERIFICATION until the code is entered
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: false,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour, single use
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const t = emailTemplates.resetPassword(url);
      void sendEmail({ to: user.email, ...t });
    },
    onPasswordReset: async ({ user }) => {
      const t = emailTemplates.passwordChanged();
      void sendEmail({ to: user.email, ...t });
      await audit(user.id, "auth.password_reset", "User", user.id);
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // signing in unverified re-sends a code
    autoSignInAfterVerification: true,
  },

  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},

  user: {
    additionalFields: {
      // input: false = can never be set or changed through the public auth API.
      role: { type: "string", defaultValue: "CLIENT", input: false },
      accountStatus: { type: "string", defaultValue: "PENDING_VERIFICATION", input: false },
      termsVersion: { type: "string", required: false, input: false },
      termsAcceptedAt: { type: "date", required: false, input: false },
      marketingOptIn: { type: "boolean", defaultValue: false, input: true },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days absolute (D-14: confirm)
    updateAge: 60 * 60 * 24, // refresh expiry at most daily
    freshAge: 60 * 15, // sensitive actions need a sign-in from the last 15 minutes
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    // TODO(launch): switch to "database" storage when deploying more than one instance.
    storage: "memory",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 300, max: 3 },
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
      "/email-otp/verify-email": { window: 60, max: 5 },
      "/two-factor/verify-totp": { window: 60, max: 5 },
      "/two-factor/verify-backup-code": { window: 60, max: 5 },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Public signup always creates a CLIENT. Admins are provisioned by script only.
          return {
            data: {
              ...user,
              email: user.email.trim().toLowerCase(),
              role: "CLIENT",
              accountStatus: user.emailVerified ? "ACTIVE" : "PENDING_VERIFICATION",
              termsVersion: TERMS_VERSION,
              termsAcceptedAt: new Date(),
            },
          };
        },
        after: async (user) => {
          await db.clientProfile.upsert({
            where: { userId: user.id },
            update: {},
            create: { userId: user.id },
          });
        },
      },
      update: {
        before: async (data) => {
          // Email verified → account becomes ACTIVE (unless it was suspended/deactivated).
          if (data.emailVerified === true && data.id) {
            const current = await db.user.findUnique({
              where: { id: String(data.id) },
              select: { accountStatus: true },
            });
            if (current?.accountStatus === "PENDING_VERIFICATION") {
              return { data: { ...data, accountStatus: "ACTIVE" } };
            }
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { accountStatus: true },
          });
          if (user?.accountStatus === "SUSPENDED" || user?.accountStatus === "DEACTIVATED") {
            throw new APIError("FORBIDDEN", {
              message: "This account is not active. Contact support for help.",
            });
          }
        },
        after: async (session) => {
          await db.user.update({
            where: { id: session.userId },
            data: { lastLoginAt: new Date() },
          });
        },
      },
    },
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 60 * 10, // "Code expires in 10 minutes" (design)
      allowedAttempts: 5,
      storeOTP: "hashed",
      overrideDefaultEmailVerification: true,
      // Changing email: a code goes to the NEW address; the change applies once it's entered.
      changeEmail: { enabled: true },
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type === "email-verification") {
          void sendEmail({ to: email, ...emailTemplates.verifyEmail(otp) });
        } else if (type === "change-email") {
          void sendEmail({ to: email, ...emailTemplates.changeEmailCode(otp) });
        }
      },
    }),
    twoFactor({
      issuer: "VicSmart Admin",
      backupCodeOptions: { amount: 10, length: 10 },
      trustDeviceMaxAge: 60 * 60 * 24 * 30, // "Trust this browser for 30 days"
    }),
    nextCookies(), // must be last: lets server actions set auth cookies
  ],
});

export type Session = typeof auth.$Infer.Session;

/** Append-only security audit record (PRD §13.3). Never pass secrets in metadata. */
export async function audit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, string | number | boolean | null>,
) {
  try {
    await db.auditLog.create({ data: { actorId, action, entityType, entityId, metadata } });
  } catch (err) {
    console.error("[audit] failed to write", action, err);
  }
}

export const authConfig = { googleConfigured };
