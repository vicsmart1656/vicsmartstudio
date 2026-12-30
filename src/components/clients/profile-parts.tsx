import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, CheckCircle2, MapPin, Star } from "lucide-react";
import { Stars } from "@/components/ui/stars";
import type { ClientProfileData } from "@/lib/clients";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import type { OrderSnapshot } from "@/lib/order-status";

const joined = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(d);

/** Round photo, or the first letter of the name. */
export function ClientAvatar({
  name,
  image,
  className = "size-24 text-4xl",
}: {
  name: string;
  image: string | null;
  className?: string;
}) {
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element -- private avatar route
    <img src={image} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <span
      aria-hidden
      className={`${className} grid shrink-0 place-items-center rounded-full bg-white/15 font-bold`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Navy profile banner: photo, name, country, join date, projects and rating. */
export function ProfileHero({ data, action }: { data: ClientProfileData; action?: ReactNode }) {
  const { user, completed, reviews, average } = data;
  return (
    <section
      aria-label="Profile"
      className="relative overflow-hidden rounded-xl bg-deep-navy text-white shadow-[0_20px_50px_-24px_rgb(29_78_216/0.6)]"
    >
      <HeroBackdrop />
      <div className="relative flex flex-wrap items-center gap-6 px-6 py-8 sm:px-10">
        <ClientAvatar
          name={user.name}
          image={user.image}
          className="size-24 text-4xl ring-4 ring-white/25"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="type-headline-lg break-words">{user.name}</h1>
          <ul className="flex flex-wrap gap-2 type-body-sm">
            <Fact icon={MapPin}>
              {user.country ? countryName(user.country) : "Country not detected yet"}
            </Fact>
            <Fact icon={CalendarDays}>Joined {joined(user.createdAt)}</Fact>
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
        {action}
      </div>
    </section>
  );
}

/** Victor's reviews of a client, newest first. */
export function ReviewList({
  reviews,
  orderHref,
  empty,
}: {
  reviews: ClientProfileData["reviews"];
  orderHref: (orderId: string) => string;
  empty: string;
}) {
  if (!reviews.length)
    return (
      <p className="rounded-lg border border-white/80 glass px-6 py-10 text-center type-body-md text-on-surface-variant">
        {empty}
      </p>
    );
  return (
    <ul className="flex flex-col gap-3">
      {reviews.map((r) => (
        <li key={r.id} className="flex flex-col gap-2 rounded-lg border border-white/80 glass p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Stars rating={r.rating} />
            <span className="type-body-sm text-on-surface-variant">{formatDate(r.createdAt)}</span>
          </div>
          <p className="type-body-md whitespace-pre-line text-on-surface">{r.comment}</p>
          <Link
            href={orderHref(r.orderId)}
            className="self-start type-body-sm text-primary hover:underline"
          >
            {(r.order.scopeSnapshot as OrderSnapshot).serviceTitle} · {r.order.orderCode}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HeroBackdrop() {
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(120deg,#0B1326_0%,#132a6b_55%,#1D4ED8_100%)]"
      />
      <div
        aria-hidden
        className="absolute -top-24 -right-16 size-80 rounded-full bg-[#60a5fa]/35 blur-3xl"
      />
    </>
  );
}

function Fact({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-white ring-1 ring-white/20">
      <Icon aria-hidden className="size-4" />
      {children}
    </li>
  );
}
