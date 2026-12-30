import "server-only";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { ACTIVE_STATUSES } from "@/lib/order-status";

/*
 * How money is counted (all amounts per currency, before Paystack fees):
 * - An order's money is "in progress" from payment until the client approves it.
 * - Once the order is completed it is earned.
 * Paystack settles payments straight into Victor's bank account, so there are
 * no withdrawals to track here.
 */

const PAID = { paymentStatus: "PAID" } as const;

/** Currencies with any paid order, most used first; USD when there's nothing yet. */
export async function earningCurrencies(): Promise<string[]> {
  const orders = await db.order.groupBy({ by: ["currency"], where: PAID, _count: true });
  const list = orders.sort((a, b) => b._count - a._count).map((r) => r.currency);
  return list.length ? list : ["USD"];
}

/** Paid orders still being worked on or reviewed. */
export async function inProgress(currency: string) {
  const active = await db.order.aggregate({
    where: { ...PAID, currency, status: { in: ACTIVE_STATUSES } },
    _sum: { priceCents: true },
    _count: true,
  });
  return { cents: active._sum.priceCents ?? 0, orders: active._count };
}

const monthKey = (d: Date) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
const startOfMonth = (d: Date, back = 0) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - back, 1));

/** Earned (completed) per month, oldest first, plus totals by service over the same months. */
export async function monthlyEarnings(currency: string, months: number, now = new Date()) {
  const from = startOfMonth(now, months - 1);
  const orders = await db.order.findMany({
    where: { ...PAID, currency, status: "COMPLETED", completedAt: { gte: from } },
    select: { priceCents: true, completedAt: true, service: { select: { title: true } } },
  });
  const buckets = Array.from({ length: months }, (_, i) => {
    const start = startOfMonth(now, months - 1 - i);
    return { key: monthKey(start), start, cents: 0, orders: 0 };
  });
  const byService = new Map<string, number>();
  for (const o of orders) {
    const b = buckets.find((x) => x.key === monthKey(o.completedAt!));
    if (b) {
      b.cents += o.priceCents;
      b.orders += 1;
    }
    byService.set(o.service.title, (byService.get(o.service.title) ?? 0) + o.priceCents);
  }
  const total = orders.reduce((n, o) => n + o.priceCents, 0);
  return {
    months: buckets.map((b) => ({
      key: b.key,
      label: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(b.start),
      longLabel: new Intl.DateTimeFormat("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(b.start),
      cents: b.cents,
      orders: b.orders,
    })),
    services: [...byService.entries()]
      .map(([title, cents]) => ({ title, cents, share: total ? cents / total : 0 }))
      .sort((a, b) => b.cents - a.cents),
    totalCents: total,
  };
}

/** Earned this calendar month and last month (completed orders). */
export async function earnedThisMonth(currency: string, now = new Date()) {
  const [current, previous] = await Promise.all(
    [0, 1].map((back) =>
      db.order.aggregate({
        where: {
          ...PAID,
          currency,
          status: "COMPLETED",
          completedAt: { gte: startOfMonth(now, back), lt: startOfMonth(now, back - 1) },
        },
        _sum: { priceCents: true },
        _count: true,
      }),
    ),
  );
  return {
    cents: current._sum.priceCents ?? 0,
    orders: current._count,
    previousCents: previous._sum.priceCents ?? 0,
  };
}

/** Earned in the calendar year, and the average completed order value. */
export async function yearTotals(currency: string, now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const year = await db.order.aggregate({
    where: { ...PAID, currency, status: "COMPLETED", completedAt: { gte: from } },
    _sum: { priceCents: true },
    _count: true,
  });
  const cents = year._sum.priceCents ?? 0;
  return {
    year: now.getUTCFullYear(),
    cents,
    averageCents: year._count ? Math.round(cents / year._count) : 0,
  };
}

/* ---------------------------------------------------------------- History */

export type HistoryFilter = "all" | "successful" | "pending";

export type HistoryRow = {
  id: string;
  date: Date;
  title: string;
  detail: string;
  href: string;
  /** SUCCESSFUL once the order is completed; PENDING while it's still in progress. */
  status: "PENDING" | "SUCCESSFUL";
  cents: number;
};

/** Client payments (by order), newest first. */
export async function earningsHistory(
  currency: string,
  filter: HistoryFilter,
  limit: number,
): Promise<{ rows: HistoryRow[]; more: boolean }> {
  const payments = await db.payment.findMany({
    // Filter on the order's currency: USD orders are charged in naira.
    where: { status: "PAID", order: { ...PAID, currency } },
    orderBy: { updatedAt: "desc" },
    take: 2000,
    select: {
      id: true,
      updatedAt: true,
      amountCents: true,
      currency: true,
      order: {
        select: {
          id: true,
          orderCode: true,
          priceCents: true,
          currency: true,
          status: true,
          client: { select: { name: true } },
          service: { select: { title: true } },
        },
      },
    },
  });

  const rows = payments
    // Cancelled/refunded orders aren't earnings.
    .filter((p) => p.order.status === "COMPLETED" || ACTIVE_STATUSES.includes(p.order.status))
    .map((p): HistoryRow => ({
      id: p.id,
      date: p.updatedAt,
      title: `Order ${p.order.orderCode} · ${p.order.service.title}`,
      detail:
        p.currency === p.order.currency
          ? p.order.client.name
          : `${p.order.client.name} · paid ${formatMoney(p.amountCents, p.currency)}`,
      href: `/admin/orders/${p.order.id}`,
      status: p.order.status === "COMPLETED" ? "SUCCESSFUL" : "PENDING",
      cents: p.order.priceCents,
    }))
    .filter((r) =>
      filter === "all"
        ? true
        : filter === "successful"
          ? r.status === "SUCCESSFUL"
          : r.status === "PENDING",
    );

  return { rows: rows.slice(0, limit), more: rows.length > limit };
}
