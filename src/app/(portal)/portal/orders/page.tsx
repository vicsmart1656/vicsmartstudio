import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, FilterTabs, OrderList } from "@/components/orders/order-parts";
import { ButtonLink } from "@/components/ui/button";
import { db } from "@/lib/db";
import { ACTIVE_STATUSES, type OrderStatus } from "@/lib/order-status";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "My orders" };

const TABS = {
  active: { label: "Active", statuses: ACTIVE_STATUSES },
  unpaid: { label: "Awaiting payment", statuses: ["PENDING_PAYMENT"] },
  completed: { label: "Completed", statuses: ["COMPLETED"] },
  closed: { label: "Cancelled", statuses: ["CANCELLED", "REFUNDED", "DISPUTED"] },
} satisfies Record<string, { label: string; statuses: OrderStatus[] }>;
type Tab = keyof typeof TABS;

export default function ClientOrdersPage({ searchParams }: PageProps<"/portal/orders">) {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">My orders</h1>
        <p className="type-body-md text-on-surface-variant">
          Track progress, review deliveries and request revisions.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading orders…</p>}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Orders({ searchParams }: Pick<PageProps<"/portal/orders">, "searchParams">) {
  const { user } = await requireClient("/portal/orders");
  const sp = await searchParams;
  const tab: Tab = typeof sp.tab === "string" && sp.tab in TABS ? (sp.tab as Tab) : "active";

  const [counts, orders] = await Promise.all([
    db.order.groupBy({ by: ["status"], where: { clientId: user.id }, _count: true }),
    db.order.findMany({
      where: { clientId: user.id, status: { in: TABS[tab].statuses } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const count = (t: Tab) =>
    counts
      .filter((c) => (TABS[t].statuses as OrderStatus[]).includes(c.status))
      .reduce((n, c) => n + c._count, 0);

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs
        label="Order status"
        active={tab}
        tabs={(Object.keys(TABS) as Tab[]).map((k) => ({
          key: k,
          label: TABS[k].label,
          count: count(k),
        }))}
        hrefFor={(k) => (k === "active" ? "/portal/orders" : `/portal/orders?tab=${k}`)}
      />
      {orders.length ? (
        <OrderList orders={orders} hrefBase="/portal/orders" />
      ) : (
        <EmptyState>
          <p>No {TABS[tab].label.toLowerCase()} orders.</p>
          {tab === "active" && <ButtonLink href="/portal/services">Browse services</ButtonLink>}
        </EmptyState>
      )}
    </div>
  );
}
