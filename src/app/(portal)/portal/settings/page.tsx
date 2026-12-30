import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogOut, MapPin } from "lucide-react";
import { AvatarField } from "@/components/account/avatar-field";
import { DeletionRequest } from "@/components/account/deletion-request";
import { EmailPreferences, type PreferenceCopy } from "@/components/account/email-preferences";
import { PasswordForm } from "@/components/account/password-form";
import { ProfileForm } from "@/components/account/profile-form";
import { Pill, SettingsSection } from "@/components/account/section";
import { SessionsList } from "@/components/account/sessions-list";
import { ButtonLink } from "@/components/ui/button";
import { activeSessions, signInMethods } from "@/lib/account";
import { countryName } from "@/lib/countries";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

const preferenceCopy: PreferenceCopy = {
  orders: {
    label: "Order & delivery updates",
    description: "Email me when work is delivered, approved, or an order changes.",
  },
  messages: {
    label: "Messages from Victor",
    description: "Email me when Victor replies in our chat.",
  },
  offers: {
    label: "Custom offers",
    description: "Email me when Victor sends a custom offer.",
  },
  marketing: {
    label: "Studio news & tips",
    description:
      "Occasional emails about new services and YouTube tips. Off unless you turn it on.",
  },
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">Account Settings</h1>
        <p className="type-body-md text-on-surface-variant">
          Your name, photo and email, notifications, password and security.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const { user, session } = await requireClient("/portal/settings");
  const [prefs, methods, sessions] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        emailOrders: true,
        emailMessages: true,
        emailOffers: true,
        marketingOptIn: true,
        deletionRequestedAt: true,
        country: true,
        image: true,
      },
    }),
    signInMethods(user.id),
    activeSessions(user.id, session.id),
  ]);

  return (
    <>
      <SettingsSection
        id="account"
        title="Your account"
        description="Victor sees your name, photo and country on your orders and messages."
      >
        <AvatarField
          name={user.name}
          image={prefs.image ?? null}
          hint="Square photos work best. Only you and the studio can see it."
        />
        <p className="flex items-center gap-1.5 type-body-sm text-on-surface-variant">
          <MapPin aria-hidden className="size-4" />
          Country: {prefs.country ? countryName(prefs.country) : "not detected yet"}
          <span>· set automatically from where you signed up</span>
        </p>
        <ProfileForm email={user.email} initial={{ name: user.name, country: "" }} emailChange />
      </SettingsSection>

      <SettingsSection
        id="notifications"
        title="Email notifications"
        description="You'll always see updates in the portal and get payment receipts and security emails. Choose what else lands in your inbox."
      >
        <EmailPreferences
          copy={preferenceCopy}
          initial={{
            orders: prefs.emailOrders,
            messages: prefs.emailMessages,
            offers: prefs.emailOffers,
            marketing: prefs.marketingOptIn,
          }}
        />
      </SettingsSection>

      <SettingsSection
        id="password"
        title={methods.hasPassword ? "Password" : "Add a password"}
        description="We'll email you whenever your password changes."
      >
        <PasswordForm hasPassword={methods.hasPassword} />
      </SettingsSection>

      <SettingsSection
        id="sign-in"
        title="Sign-in methods"
        description="Ways you can sign in to VicSmart."
      >
        <ul className="flex flex-wrap gap-2">
          {methods.providers.map((p) => (
            <li key={p.id}>
              <Pill tone="success">
                {p.label} · since {formatDate(new Date(p.since))}
              </Pill>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="devices"
        title="Where you're signed in"
        description="Don't recognise a device? Sign it out and change your password."
      >
        <SessionsList sessions={sessions} />
      </SettingsSection>

      <SettingsSection
        id="delete"
        title="Delete your account"
        tone="danger"
        description="Send a request and Victor will confirm with you before anything is removed."
      >
        <DeletionRequest requestedAt={prefs.deletionRequestedAt?.toISOString() ?? null} />
      </SettingsSection>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/80 glass p-6">
        <div>
          <h2 className="type-title-lg text-on-surface">Sign out of VicSmart</h2>
          <p className="type-body-md text-on-surface-variant">End your session on this browser.</p>
        </div>
        <ButtonLink
          href="/logout"
          variant="secondary"
          leadingIcon={<LogOut aria-hidden className="size-4" />}
        >
          Log Out
        </ButtonLink>
      </section>

      <SettingsSection
        id="privacy"
        title="Privacy"
        description={
          <>
            How we handle your data is set out in the{" "}
            <Link href="/privacy" className="rounded-sm text-primary focus-ring hover:underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="rounded-sm text-primary focus-ring hover:underline">
              Terms of Service
            </Link>
            . Want a copy of your data? Ask Victor in{" "}
            <Link
              href="/portal/messages"
              className="rounded-sm text-primary focus-ring hover:underline"
            >
              Messages
            </Link>
            .
          </>
        }
      />
    </>
  );
}
