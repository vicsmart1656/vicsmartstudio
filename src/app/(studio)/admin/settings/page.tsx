import type { Metadata } from "next";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { AvatarField } from "@/components/account/avatar-field";
import { BackupCodes } from "@/components/account/backup-codes";
import { EmailPreferences, type PreferenceCopy } from "@/components/account/email-preferences";
import { ProfileForm } from "@/components/account/profile-form";
import { MeetingLinkForm } from "@/components/account/meeting-link-form";
import { NairaRateForm } from "@/components/account/naira-rate-form";
import { Pill, SettingsSection } from "@/components/account/section";
import { SessionsList } from "@/components/account/sessions-list";
import { activeSessions } from "@/lib/account";
import { authConfig } from "@/lib/auth";
import { COUNTRIES } from "@/lib/countries";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { paymentsMode } from "@/lib/paystack";
import { requireAdmin } from "@/lib/session";
import { storageDriver } from "@/lib/storage";

export const metadata: Metadata = { title: "Account settings" };

const preferenceCopy: PreferenceCopy = {
  orders: {
    label: "Orders",
    description: "Email me about new paid orders, approvals and revision requests.",
  },
  messages: {
    label: "Client messages",
    description: "Email me when a client writes in their thread.",
  },
  offers: {
    label: "Custom offers",
    description: "Email me when a client accepts or declines an offer.",
  },
  marketing: null,
};

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">Account settings</h1>
        <p className="type-body-md text-on-surface-variant">
          Your studio account, security and connected services.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const { user, session } = await requireAdmin();
  const [prefs, sessions] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        emailOrders: true,
        emailMessages: true,
        emailOffers: true,
        country: true,
        meetingUrl: true,
        ngnPerUsd: true,
        ngnRateUpdatedAt: true,
      },
    }),
    activeSessions(user.id, session.id),
  ]);

  return (
    <>
      <SettingsSection
        id="account"
        title="Your account"
        description="Your name, photo and country appear on service pages and next to your messages."
      >
        <AvatarField
          name={user.name}
          image={user.image ?? null}
          hint="Square photos work best. Anyone viewing a service page can see it."
        />
        <ProfileForm
          email={user.email}
          initial={{ name: user.name, country: prefs.country ?? "" }}
          countries={COUNTRIES}
          countryHint="Shown next to your name on service pages."
        />
      </SettingsSection>

      <SettingsSection
        id="calls"
        title="Calls"
        description="The phone and video buttons in Messages share this Google Meet link with the client, on your side and theirs."
        badge={prefs.meetingUrl ? <Pill tone="success">On</Pill> : <Pill>Off</Pill>}
      >
        <MeetingLinkForm initial={prefs.meetingUrl ?? ""} />
      </SettingsSection>

      <SettingsSection
        id="payments"
        title="Payments"
        description={`Your Paystack account is paid in naira, so clients pay the naira amount for your USD prices at this rate. Update it when the rate moves.${prefs.ngnRateUpdatedAt ? ` Last updated ${formatDate(prefs.ngnRateUpdatedAt)}.` : ""}`}
        badge={prefs.ngnPerUsd ? <Pill tone="success">Set</Pill> : <Pill>Not set</Pill>}
      >
        <NairaRateForm initial={prefs.ngnPerUsd ? String(prefs.ngnPerUsd) : ""} />
      </SettingsSection>

      <SettingsSection
        id="notifications"
        title="Email notifications"
        description="Everything always appears under the bell. Choose what's also emailed to you."
      >
        <EmailPreferences
          copy={preferenceCopy}
          initial={{
            orders: prefs.emailOrders,
            messages: prefs.emailMessages,
            offers: prefs.emailOffers,
            marketing: false,
          }}
        />
      </SettingsSection>

      <SettingsSection
        id="two-factor"
        title="Two-factor authentication"
        description="Your authenticator app is needed at every studio sign-in. Backup codes get you in if you lose your phone."
        badge={
          <Pill tone="success">
            <ShieldCheck aria-hidden className="size-3.5" />
            On
          </Pill>
        }
      >
        <BackupCodes />
      </SettingsSection>

      <SettingsSection
        id="devices"
        title="Where you're signed in"
        description="Don't recognise a device? Sign it out and change your password."
      >
        <SessionsList sessions={sessions} />
      </SettingsSection>

      <SettingsSection
        id="integrations"
        title="Connected services"
        description="Set in the hosting environment's variables. Nothing secret is shown here."
      >
        <Integrations />
      </SettingsSection>
    </>
  );
}

function Integrations() {
  const payments = paymentsMode();
  const storage = storageDriver();
  const email = Boolean(process.env.RESEND_API_KEY);
  const rows = [
    {
      name: "Payments (Paystack)",
      ok: payments === "paystack",
      state:
        payments === "paystack"
          ? process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")
            ? "Connected in test mode: no real money moves"
            : "Connected"
          : payments === "simulated"
            ? "Test mode: simulated checkout (development only)"
            : "Not connected: checkout is turned off",
    },
    {
      name: "Email (Resend)",
      ok: email,
      state: email
        ? "Connected"
        : process.env.NODE_ENV === "production"
          ? "Not connected: emails aren't being sent"
          : "Not connected: emails print to the dev console",
    },
    {
      name: "File storage",
      ok: storage === "s3",
      state:
        storage === "s3"
          ? "Connected (S3-compatible bucket)"
          : storage === "local"
            ? "Local disk (development only)"
            : "Not connected: uploads are turned off",
    },
    {
      name: "Sign in with Google",
      ok: authConfig.googleConfigured,
      state: authConfig.googleConfigured
        ? "Connected"
        : "Not set up: Google sign-in won't work yet",
    },
  ];
  return (
    <ul className="flex flex-col divide-y divide-outline-variant rounded-md border border-outline-variant">
      {rows.map((r) => (
        <li key={r.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="type-label-lg text-on-surface">{r.name}</span>
          <span
            className={
              r.ok
                ? "inline-flex items-center gap-1.5 type-body-sm text-on-success-container"
                : "inline-flex items-center gap-1.5 type-body-sm text-on-surface-variant"
            }
          >
            <span
              aria-hidden
              className={r.ok ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-outline"}
            />
            {r.state}
          </span>
        </li>
      ))}
    </ul>
  );
}
