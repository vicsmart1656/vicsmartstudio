import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Hourglass,
  MessageSquare,
  MousePointerClick,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import { OrderList } from "@/components/orders/order-parts";
import { GigCard } from "@/components/services/gig-card";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { ACTIVE_STATUSES } from "@/lib/order-status";
import { unreadCounts } from "@/lib/notifications";
import { categoryLabels, deliveryLabel, getPublicServices, getStudioProfile } from "@/lib/services";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default function ClientDashboardPage() {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { user } = await requireClient("/portal/dashboard");
  const [counts, attention, active, services, unread] = await Promise.all([
    db.order.groupBy({ by: ["status"], where: { clientId: user.id }, _count: true }),
    db.order.findMany({
      where: {
        clientId: user.id,
        status: { in: ["AWAITING_APPROVAL", "PENDING_PAYMENT", "NEEDS_INFORMATION"] },
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.order.findMany({
      where: { clientId: user.id, status: { in: ["IN_PROGRESS", "REVISION_REQUESTED"] } },
      orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      take: 5,
    }),
    getPublicServices(),
    unreadCounts(user),
  ]);
  const studio = await getStudioProfile();
  const count = (...s: string[]) =>
    counts.filter((c) => s.includes(c.status)).reduce((n, c) => n + c._count, 0);
  const total = counts.reduce((n, c) => n + c._count, 0);

  const kpis = [
    {
      label: "Active orders",
      tint: "bg-primary-container/45 text-primary",
      value: count(...ACTIVE_STATUSES),
      icon: Clock,
      href: "/portal/orders",
    },
    {
      label: "Awaiting your approval",
      tint: "bg-warning-container text-on-warning-container",
      value: count("AWAITING_APPROVAL"),
      icon: Hourglass,
      href: "/portal/orders",
    },
    {
      label: "Unread messages",
      tint: "bg-secondary-container text-on-secondary-container",
      value: unread.messages,
      icon: MessageSquare,
      href: "/portal/messages",
    },
    {
      label: "Completed",
      tint: "bg-success-container text-on-success-container",
      value: count("COMPLETED"),
      icon: CheckCircle2,
      href: "/portal/orders?tab=completed",
    },
  ];

  const firstName = user.name.split(" ")[0];
  const review = attention.filter((o) => o.status === "AWAITING_APPROVAL");
  const unpaid = attention.find((o) => o.status === "PENDING_PAYMENT");
  const next = active.find((o) => o.dueAt);
  const service = (o: { scopeSnapshot: unknown }) =>
    (o.scopeSnapshot as { serviceTitle?: string }).serviceTitle ?? "your order";
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  // One clear next step, most urgent first.
  const hero =
    total === 0
      ? {
          line: "Let's make your channel's next video stand out.",
          cta: { href: "/portal/services", label: "Browse services" },
        }
      : review.length
        ? {
            line: `${plural(review.length, "delivery is", "deliveries are")} ready for your review.`,
            cta: {
              href: `/portal/orders/${review[0].id}`,
              label: review.length === 1 ? "Review delivery" : "Review the first one",
            },
          }
        : unpaid
          ? {
              line: `Finish checkout for ${service(unpaid)} and Victor can start.`,
              cta: { href: `/portal/orders/${unpaid.id}`, label: "Complete payment" },
            }
          : active.length
            ? {
                line: `Victor is working on ${plural(active.length, "order", "orders")} for you.`,
                cta: { href: "/portal/messages", label: "Message Victor" },
              }
            : {
                line: "Ready for your next project?",
                cta: { href: "/portal/services", label: "Order a service" },
              };

  return (
    <div className="flex flex-col gap-8">
      <header className="relative overflow-hidden rounded-xl bg-deep-navy px-6 py-8 text-white shadow-[0_20px_50px_-24px_rgb(29_78_216/0.6)] sm:px-10 sm:py-10">
        <HeroGlow />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-2xl flex-col gap-2">
            <p className="flex items-center gap-2 type-label-lg text-white/80">
              <Sparkles aria-hidden className="size-4" />
              Your studio dashboard
            </p>
            <h1 className="type-headline-lg">Welcome back, {firstName}</h1>
            <p className="type-body-lg text-white/90">{hero.line}</p>
            {next?.dueAt && (
              <p className="mt-1 flex w-fit items-center gap-2 rounded-full bg-white/12 px-3 py-1 type-body-sm text-white ring-1 ring-white/20">
                <CalendarClock aria-hidden className="size-4" />
                Next delivery: {service(next)} ·{" "}
                {next.dueAt.getTime() < requestTime() ? "was due" : "due"} {formatDate(next.dueAt)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink
              href={hero.cta.href}
              variant="inverse"
              size="lg"
              trailingIcon={<ArrowRight aria-hidden className="size-4" />}
            >
              {hero.cta.label}
            </ButtonLink>
            {total > 0 && hero.cta.href !== "/portal/services" && (
              <ButtonLink
                href="/portal/services"
                size="lg"
                className="border border-white/40 bg-white/10 text-white hover:bg-white/20 active:bg-white/25"
              >
                Order a service
              </ButtonLink>
            )}
          </div>
        </div>
      </header>

      {total === 0 ? (
        <FirstProject />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon, href, tint }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="group flex items-center gap-4 rounded-lg border border-white/80 glass p-5 focus-ring transition-transform hover:-translate-y-0.5"
                >
                  <span className={cn("grid size-12 place-items-center rounded-lg", tint)}>
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="flex flex-col">
                    <span className="type-headline-md text-on-surface tabular-nums">{value}</span>
                    <span className="type-body-sm text-on-surface-variant">{label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {attention.length > 0 && (
            <section aria-labelledby="attention" className="flex flex-col gap-3">
              <h2 id="attention" className="flex items-center gap-2 type-title-lg text-on-surface">
                <span aria-hidden className="size-2 rounded-full bg-warning" />
                Needs your attention
              </h2>
              <OrderList orders={attention} hrefBase="/portal/orders" />
            </section>
          )}

          <section aria-labelledby="in-progress" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="in-progress"
                className="flex items-center gap-2 type-title-lg text-on-surface"
              >
                <span aria-hidden className="size-2 rounded-full bg-primary" />
                In progress
              </h2>
              <Link
                href="/portal/orders"
                className="flex items-center gap-1 rounded-sm type-label-lg text-primary focus-ring hover:underline"
              >
                All orders
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
            {active.length ? (
              <OrderList orders={active} hrefBase="/portal/orders" />
            ) : (
              <p className="rounded-lg border border-white/80 glass px-5 py-8 text-center type-body-md text-on-surface-variant">
                Nothing in progress right now.
              </p>
            )}
          </section>
        </>
      )}

      {services.length > 0 && (
        <section aria-labelledby="explore" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="explore" className="type-title-lg text-on-surface">
                {total === 0 ? "Popular services" : "Order something new"}
              </h2>
              <p className="type-body-sm text-on-surface-variant">
                Fixed packages, clear prices and delivery times.
              </p>
            </div>
            <Link
              href="/portal/services"
              className="flex shrink-0 items-center gap-1 rounded-sm type-label-lg text-primary focus-ring hover:underline"
            >
              See all services
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.slice(0, 4).map((s) => (
              <li key={s.slug}>
                <GigCard
                  gig={{
                    slug: s.slug,
                    href: `/portal/services/${s.slug}`,
                    title: s.title,
                    categoryLabel: categoryLabels[s.category],
                    icon: s.icon,
                    cover: s.cover,
                    studio: { name: studio.name, image: studio.image },
                    fromCents: s.from.priceCents,
                    currency: s.from.currency,
                    delivery: deliveryLabel(s.packages[0]),
                    monthly: s.billing === "MONTHLY",
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The time this request is rendered (server components render once per request). */
const requestTime = () => Date.now();

const steps = [
  {
    icon: MousePointerClick,
    title: "Pick a service and package",
    text: "Every package has a fixed price, delivery time and number of revisions.",
  },
  {
    icon: CreditCard,
    title: "Answer a few questions and pay",
    text: "Share what Victor needs to start. Work begins as soon as payment goes through.",
  },
  {
    icon: PackageCheck,
    title: "Review and approve",
    text: "Get your delivery here, then approve it or ask for a revision.",
  },
];

/** Shown until the first order: how ordering works, with a clear first step. */
function FirstProject() {
  return (
    <section
      aria-labelledby="first-project"
      className="flex flex-col gap-6 rounded-lg border border-white/80 glass p-6 lg:p-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="first-project" className="type-headline-sm text-on-surface">
            Start your first project
          </h2>
          <p className="type-body-md text-on-surface-variant">
            You haven&apos;t ordered yet. Ordering takes about two minutes:
          </p>
        </div>
        <ButtonLink
          href="/portal/services"
          trailingIcon={<ArrowRight aria-hidden className="size-4" />}
        >
          Browse services
        </ButtonLink>
      </div>
      <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li
            key={title}
            className="flex flex-col gap-3 rounded-md bg-surface-container-low/80 p-5"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-md bg-primary-container/40 text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="type-label-md text-on-surface-variant">Step {i + 1}</span>
            </div>
            <h3 className="type-title-md text-on-surface">{title}</h3>
            <p className="type-body-sm text-on-surface-variant">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Light accents inside the dark hero; text sits on the solid navy, so contrast holds. */
function HeroGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[linear-gradient(120deg,#0B1326_0%,#132a6b_55%,#1D4ED8_100%)]" />
      <div className="absolute -top-24 -right-16 size-80 rounded-full bg-[#60a5fa]/35 blur-3xl" />
      <div className="absolute -bottom-28 left-1/3 size-72 rounded-full bg-[#a78bfa]/25 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:18px_18px]" />
    </div>
  );
}
