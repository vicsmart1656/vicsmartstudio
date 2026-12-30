import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, FilterTabs, OrderList } from "@/components/orders/order-parts";
import { db } from "@/lib/db";
import { type OrderStatus } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Orders · Studio" };

const TABS = {
  todo: {
    label: "Active Orders",
    statuses: ["IN_PROGRESS", "REVISION_REQUESTED", "NEEDS_INFORMATION"],
  },
  review: { label: "Awaiting Approval", statuses: ["AWAITING_APPROVAL"] },
  unpaid: { label: "Awaiting Payment", statuses: ["PENDING_PAYMENT"] },
  completed: { label: "Completed", statuses: ["COMPLETED"] },
  closed: { label: "Cancelled", statuses: ["CANCELLED", "REFUNDED", "DISPUTED"] },
} satisfies Record<string, { label: string; statuses: OrderStatus[] }>;
type Tab = keyof typeof TABS;

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-lg text-on-surface">Orders</h1>
        <p className="type-body-md text-on-surface-variant">
          Everything clients have ordered, most urgent first.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading orders…</p>}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Orders({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab: Tab = typeof sp.tab === "string" && sp.tab in TABS ? (sp.tab as Tab) : "todo";
  const statuses: OrderStatus[] = TABS[tab].statuses;

  const [counts, orders] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.findMany({
      where: { status: { in: statuses } },
      // Work queue: soonest due first; history: newest first.
      orderBy:
        tab === "todo" || tab === "review"
          ? [{ dueAt: "asc" }, { createdAt: "asc" }]
          : { createdAt: "desc" },
      include: { client: { select: { name: true } } },
      take: 200,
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
        hrefFor={(k) => (k === "todo" ? "/admin/orders" : `/admin/orders?tab=${k}`)}
      />
      {orders.length ? (
        <OrderList
          orders={orders.map((o) => ({ ...o, clientName: o.client.name }))}
          hrefBase="/admin/orders"
        />
      ) : (
        <EmptyState>
          <p>No orders here.</p>
        </EmptyState>
      )}
    </div>
  );
}
