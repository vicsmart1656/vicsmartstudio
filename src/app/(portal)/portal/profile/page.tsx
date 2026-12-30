import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Settings } from "lucide-react";
import { ProfileHero, ReviewList } from "@/components/clients/profile-parts";
import { ButtonLink } from "@/components/ui/button";
import { clientProfile } from "@/lib/clients";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

/** Read-only profile: who you are to the studio, and Victor's reviews. Editing lives in Settings. */
export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const { user } = await requireClient("/portal/profile");
  const data = await clientProfile(user.id);
  if (!data) notFound();
  return (
    <>
      <ProfileHero
        data={data}
        action={
          <ButtonLink
            href="/portal/settings"
            variant="inverse"
            leadingIcon={<Settings aria-hidden className="size-4" />}
          >
            Edit in settings
          </ButtonLink>
        }
      />
      <section aria-labelledby="reviews" className="flex flex-col gap-3">
        <h2 id="reviews" className="type-title-lg text-on-surface">
          Reviews on VicSmart
        </h2>
        <ReviewList
          reviews={data.reviews}
          orderHref={(id) => `/portal/orders/${id}`}
          empty="After a project is completed, Victor may leave a short review of working with you. It will appear here."
        />
      </section>
    </>
  );
}
