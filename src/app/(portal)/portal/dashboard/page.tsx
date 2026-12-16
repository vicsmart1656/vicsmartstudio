import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Hourglass } from "lucide-react";
import { EmptyState, OrderList } from "@/components/orders/order-parts";
import { ButtonLink } from "@/components/ui/button";
import { db } from "@/lib/db";
import { ACTIVE_STATUSES } from "@/lib/order-status";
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
  const [counts, attention, active] = await Promise.all([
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
  ]);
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
        <ButtonLink href="/services" variant="secondary">
          Order a service
        </ButtonLink>
      </header>

      {total === 0 ? (
        <EmptyState>
          <p className="type-title-md text-on-surface">No orders yet</p>
          <p>Pick a service and package to get started. Your orders will show up here.</p>
          <ButtonLink href="/services">Browse services</ButtonLink>
        </EmptyState>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
    </div>
  );
}
