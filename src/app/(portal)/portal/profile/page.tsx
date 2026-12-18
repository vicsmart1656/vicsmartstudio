import type { Metadata } from "next";
import { Suspense } from "react";
import { MonitorPlay } from "lucide-react";
import { AvatarField } from "@/components/account/avatar-field";
import { ProfileForm } from "@/components/account/profile-form";
import { SettingsSection } from "@/components/account/section";
import { NICHES, timeZones } from "@/lib/account";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">Creator Profile</h1>
        <p className="type-body-md text-on-surface-variant">
          Your details and YouTube channel, so Victor can tailor pacing, thumbnails and metadata to
          your uploads.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const { user } = await requireClient("/portal/profile");
  const [profile, completed] = await Promise.all([
    db.clientProfile.findUnique({ where: { userId: user.id } }),
    db.order.count({ where: { clientId: user.id, status: "COMPLETED" } }),
  ]);
  const channel = profile?.channelName;

  return (
    <>
      <section
        aria-label="Summary"
        className="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-lowest p-6 lg:p-8"
      >
        <div className="flex flex-col gap-1">
          <p className="type-title-lg text-on-surface">{user.name}</p>
          <p className="flex flex-wrap items-center gap-x-2 type-body-md text-on-surface-variant">
            {channel ? (
              <span className="inline-flex items-center gap-1.5">
                <MonitorPlay aria-hidden className="size-4" />
                {profile?.channelUrl ? (
                  <a
                    href={profile.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm text-primary focus-ring hover:underline"
                  >
                    {channel}
                  </a>
                ) : (
                  channel
                )}
              </span>
            ) : (
              <span>No channel added yet</span>
            )}
            <span aria-hidden>·</span>
            <span>Member since {memberSince(user.createdAt)}</span>
            <span aria-hidden>·</span>
            <span>
              {completed} completed order{completed === 1 ? "" : "s"}
            </span>
          </p>
        </div>
        <AvatarField name={user.name} image={user.image ?? null} />
      </section>

      <SettingsSection
        id="details"
        title="Personal & channel information"
        description="Victor uses this when tailoring pacing, thumbnails and metadata for your uploads."
      >
        <ProfileForm
          email={user.email}
          initial={{
            name: user.name,
            channelName: profile?.channelName ?? "",
            channelUrl: profile?.channelUrl ?? "",
            niche: profile?.niche ?? "",
            timeZone: profile?.timeZone ?? "",
            businessName: profile?.businessName ?? "",
            styleNotes: profile?.styleNotes ?? "",
            country: "",
          }}
          channel={{ niches: NICHES, timeZones: timeZones() }}
        />
      </SettingsSection>
    </>
  );
}

function memberSince(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(date);
}
