import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, MapPin, Settings, Star } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Stars } from "@/components/ui/stars";
import { countryName } from "@/lib/countries";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import type { OrderSnapshot } from "@/lib/order-status";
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
  const [me, completed, reviews] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { name: true, image: true, country: true, createdAt: true },
    }),
    db.order.count({ where: { clientId: user.id, status: "COMPLETED" } }),
    db.clientReview.findMany({
      where: { clientId: user.id },
      orderBy: { createdAt: "desc" },
      include: { order: { select: { orderCode: true, scopeSnapshot: true } } },
    }),
  ]);
  const average = reviews.length
    ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
    : null;

  return (
    <>
      <section
        aria-label="Profile"
        className="relative overflow-hidden rounded-xl bg-deep-navy text-white shadow-[0_20px_50px_-24px_rgb(29_78_216/0.6)]"
      >
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(120deg,#0B1326_0%,#132a6b_55%,#1D4ED8_100%)]"
        />
        <div
          aria-hidden
          className="absolute -top-24 -right-16 size-80 rounded-full bg-[#60a5fa]/35 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center gap-6 px-6 py-8 sm:px-10">
          {me.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- private avatar route
            <img
              src={me.image}
              alt=""
              className="size-24 shrink-0 rounded-full object-cover ring-4 ring-white/25"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-24 shrink-0 place-items-center rounded-full bg-white/15 text-4xl font-bold ring-4 ring-white/25"
            >
              {me.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h1 className="type-headline-lg break-words">{me.name}</h1>
            <ul className="flex flex-wrap gap-2 type-body-sm">
              <Fact icon={MapPin}>
                {me.country ? countryName(me.country) : "Country not detected yet"}
              </Fact>
              <Fact icon={CalendarDays}>
                Joined{" "}
                {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(
                  me.createdAt,
                )}
              </Fact>
              <Fact icon={CheckCircle2}>
                {completed} completed {completed === 1 ? "project" : "projects"}
              </Fact>
              {average !== null && (
                <Fact icon={Star}>
                  {average.toFixed(1)} from {reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"}
                </Fact>
              )}
            </ul>
          </div>
          <ButtonLink
            href="/portal/settings"
            variant="inverse"
            leadingIcon={<Settings aria-hidden className="size-4" />}
          >
            Edit in settings
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="reviews" className="flex flex-col gap-3">
        <h2 id="reviews" className="type-title-lg text-on-surface">
          Reviews on VicSmart
        </h2>
        {reviews.length === 0 ? (
          <p className="rounded-lg border border-white/80 glass px-6 py-10 text-center type-body-md text-on-surface-variant">
            After a project is completed, Victor may leave a short review of working with you. It
            will appear here.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {reviews.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-2 rounded-lg border border-white/80 glass p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars rating={r.rating} />
                  <span className="type-body-sm text-on-surface-variant">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                <p className="type-body-md whitespace-pre-line text-on-surface">{r.comment}</p>
                <Link
                  href={`/portal/orders/${r.orderId}`}
                  className="self-start type-body-sm text-primary hover:underline"
                >
                  {(r.order.scopeSnapshot as OrderSnapshot).serviceTitle} · {r.order.orderCode}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Fact({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-white ring-1 ring-white/20">
      <Icon aria-hidden className="size-4" />
      {children}
    </li>
  );
}
