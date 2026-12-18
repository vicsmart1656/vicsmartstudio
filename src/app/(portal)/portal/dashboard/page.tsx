import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Hourglass,
  MessageSquare,
  MousePointerClick,
  PackageCheck,
} from "lucide-react";
import { EmptyState, OrderList } from "@/components/orders/order-parts";
import { GigCard } from "@/components/services/gig-card";
import { ButtonLink } from "@/components/ui/button";
import { db } from "@/lib/db";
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
      value: count(...ACTIVE_STATUSES),
      icon: Clock,
      href: "/portal/orders",
    },
    {
      label: "Awaiting your approval",
      value: count("AWAITING_APPROVAL"),
      icon: Hourglass,
      href: "/portal/orders",
    },
    {
      label: "Unread messages",
      value: unread.messages,
      icon: MessageSquare,
      href: "/portal/messages",
    },
    {
      label: "Completed",
      value: count("COMPLETED"),
      icon: CheckCircle2,
      href: "/portal/orders?tab=completed",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-headline-md text-on-surface">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="type-body-md text-on-surface-variant">
            Here&apos;s where your projects stand.
          </p>
        </div>
        {total > 0 && (
          <ButtonLink href="/portal/services" variant="secondary">
            Order a service
          </ButtonLink>
        )}
      </header>

      {total === 0 ? (
        <FirstProject />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon, href }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="flex items-center gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-5 focus-ring transition-colors hover:border-primary"
                >
                  <span className="grid size-11 place-items-center rounded-md bg-primary-container/40 text-primary">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="flex flex-col">
                    <span className="type-headline-sm text-on-surface tabular-nums">{value}</span>
                    <span className="type-body-sm text-on-surface-variant">{label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {attention.length > 0 && (
            <section aria-labelledby="attention" className="flex flex-col gap-3">
              <h2 id="attention" className="type-title-lg text-on-surface">
                Needs your attention
              </h2>
              <OrderList orders={attention} hrefBase="/portal/orders" />
            </section>
          )}

          <section aria-labelledby="in-progress" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <h2 id="in-progress" className="type-title-lg text-on-surface">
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
              <EmptyState>
                <p>Nothing in progress right now.</p>
              </EmptyState>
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
      className="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-lowest p-6 lg:p-8"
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
          <li key={title} className="flex flex-col gap-3 rounded-md bg-surface-container-low p-5">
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
