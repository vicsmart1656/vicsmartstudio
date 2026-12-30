import "server-only";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { ACTIVE_STATUSES } from "@/lib/order-status";
import type { PayoutProvider, PayoutStatus, Prisma } from "@/generated/prisma/client";

/*
 * How money is counted (all amounts per currency, before payment-provider fees):
 * - An order's money is "in progress" from payment until the client approves it.
 * - Once the order is completed it is earned, and can be withdrawn.
 * - A withdrawal Victor records holds that amount back straight away (pending),
 *   and stays deducted once marked received. Cancelling it frees the amount.
 */

export const PAYOUT_PROVIDERS: { value: PayoutProvider; label: string }[] = [
  { value: "PAYONEER", label: "Payoneer" },
  { value: "RAENEST", label: "Raenest" },
  { value: "BANK", label: "Bank account" },
  { value: "OTHER", label: "Other" },
];
export const providerName = (p: PayoutProvider) =>
  PAYOUT_PROVIDERS.find((x) => x.value === p)?.label ?? p;

const PAID = { paymentStatus: "PAID" } as const;

/** Currencies with any paid order or payout, most used first; USD when there's nothing yet. */
export async function earningCurrencies(): Promise<string[]> {
  const [orders, payouts] = await Promise.all([
    db.order.groupBy({ by: ["currency"], where: PAID, _count: true }),
    db.payout.groupBy({ by: ["currency"], _count: true }),
  ]);
  const counts = new Map<string, number>();
  for (const r of [...orders, ...payouts])
    counts.set(r.currency, (counts.get(r.currency) ?? 0) + r._count);
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  return list.length ? list : ["USD"];
}

export type Balance = {
  currency: string;
  /** Completed orders, all time. */
  earnedCents: number;
  /** Paid orders still being worked on or reviewed. */
  inProgressCents: number;
  pendingPayoutCents: number;
  withdrawnCents: number;
  availableCents: number;
};

async function balanceWith(client: Prisma.TransactionClient, currency: string): Promise<Balance> {
  const [earned, active, payouts] = await Promise.all([
    client.order.aggregate({
      where: { ...PAID, currency, status: "COMPLETED" },
      _sum: { priceCents: true },
    }),
    client.order.aggregate({
      where: { ...PAID, currency, status: { in: ACTIVE_STATUSES } },
      _sum: { priceCents: true },
    }),
    client.payout.groupBy({
      by: ["status"],
      where: { currency, status: { in: ["PENDING", "SUCCESSFUL"] } },
      _sum: { amountCents: true },
    }),
  ]);
  const sum = (s: PayoutStatus) => payouts.find((p) => p.status === s)?._sum.amountCents ?? 0;
  const earnedCents = earned._sum.priceCents ?? 0;
  const pendingPayoutCents = sum("PENDING");
  const withdrawnCents = sum("SUCCESSFUL");
  return {
    currency,
    earnedCents,
    inProgressCents: active._sum.priceCents ?? 0,
    pendingPayoutCents,
    withdrawnCents,
    availableCents: Math.max(0, earnedCents - pendingPayoutCents - withdrawnCents),
  };
}

export const balance = (currency: string) => balanceWith(db, currency);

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
  kind: "payment" | "payout";
  title: string;
  detail: string;
  href?: string;
  status: "PENDING" | "SUCCESSFUL" | "CANCELLED";
  /** Positive for money in, negative for withdrawals. */
  cents: number;
  payoutId?: string;
};

/** Payments in (by order) and payouts out, newest first. */
export async function earningsHistory(
  currency: string,
  filter: HistoryFilter,
  limit: number,
): Promise<{ rows: HistoryRow[]; more: boolean }> {
  const [payments, payouts] = await Promise.all([
    db.payment.findMany({
      where: { status: "PAID", currency, order: PAID },
      orderBy: { updatedAt: "desc" },
      take: 2000,
      select: {
        id: true,
        updatedAt: true,
        amountCents: true,
        order: {
          select: {
            id: true,
            orderCode: true,
            status: true,
            completedAt: true,
            client: { select: { name: true } },
            service: { select: { title: true } },
          },
        },
      },
    }),
    db.payout.findMany({ where: { currency }, orderBy: { createdAt: "desc" }, take: 2000 }),
  ]);

  const rows: HistoryRow[] = [
    ...payments
      // Cancelled/refunded orders aren't earnings.
      .filter((p) => p.order.status === "COMPLETED" || ACTIVE_STATUSES.includes(p.order.status))
      .map((p): HistoryRow => ({
        id: `pay_${p.id}`,
        date: p.updatedAt,
        kind: "payment",
        title: `Order ${p.order.orderCode} · ${p.order.service.title}`,
        detail: p.order.client.name,
        href: `/admin/orders/${p.order.id}`,
        status: p.order.status === "COMPLETED" ? "SUCCESSFUL" : "PENDING",
        cents: p.amountCents,
      })),
    ...payouts.map((p): HistoryRow => ({
      id: `out_${p.id}`,
      date: p.createdAt,
      kind: "payout",
      title: `Withdrawal to ${providerName(p.provider)}`,
      detail: [p.methodLabel, p.reference && `Ref ${p.reference}`].filter(Boolean).join(" · "),
      status: p.status,
      cents: -p.amountCents,
      payoutId: p.id,
    })),
  ]
    .filter((r) =>
      filter === "all"
        ? true
        : filter === "successful"
          ? r.status === "SUCCESSFUL"
          : r.status === "PENDING",
    )
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  return { rows: rows.slice(0, limit), more: rows.length > limit };
}

/* ---------------------------------------------------------------- Payouts */

export class PayoutError extends Error {
  constructor(
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

export type PayoutInput = {
  amount: string;
  currency: string;
  methodId: string;
  reference: string;
  note: string;
};

/**
 * Record a withdrawal. The balance check and the insert happen under one
 * lock, so two quick submissions can't withdraw the same money twice.
 */
export async function recordPayout(admin: { id: string }, input: PayoutInput) {
  const errors: Record<string, string> = {};
  const text = String(input.amount ?? "")
    .trim()
    .replace(/,/g, "");
  const cents = /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : NaN;
  const currency = String(input.currency ?? "").toUpperCase();
  const reference =
    String(input.reference ?? "")
      .trim()
      .slice(0, 80) || null;
  const note =
    String(input.note ?? "")
      .trim()
      .slice(0, 500) || null;
  if (!(cents > 0)) errors.amount = "Enter an amount greater than 0.";
  if (!/^[A-Z]{3}$/.test(currency)) errors.currency = "Pick a currency.";
  const method = input.methodId
    ? await db.payoutMethod.findUnique({ where: { id: String(input.methodId) } })
    : null;
  if (!method) errors.methodId = "Pick where the money is going.";
  if (Object.keys(errors).length) throw new PayoutError("Check the highlighted fields.", errors);

  const payout = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('vicsmart.payouts'))`;
    const b = await balanceWith(tx, currency);
    if (cents > b.availableCents) {
      throw new PayoutError("Check the highlighted fields.", {
        amount: b.availableCents
          ? `You can withdraw up to ${formatMoney(b.availableCents, currency)}.`
          : "There's nothing available to withdraw yet.",
      });
    }
    return tx.payout.create({
      data: {
        methodId: method!.id,
        provider: method!.provider,
        methodLabel: method!.label,
        amountCents: cents,
        currency,
        reference,
        note,
        createdById: admin.id,
      },
    });
  });
  await audit(admin.id, "payout.recorded", "Payout", payout.id, { amountCents: cents, currency });
  return payout;
}

/** Pending → received (SUCCESSFUL) or cancelled. Settled payouts don't change again. */
export async function settlePayout(
  admin: { id: string },
  payoutId: string,
  to: "SUCCESSFUL" | "CANCELLED",
) {
  const res = await db.payout.updateMany({
    where: { id: payoutId, status: "PENDING" },
    data: { status: to, settledAt: new Date() },
  });
  if (res.count !== 1) throw new PayoutError("This withdrawal has already been settled.");
  await audit(
    admin.id,
    to === "SUCCESSFUL" ? "payout.received" : "payout.cancelled",
    "Payout",
    payoutId,
  );
}

/* --------------------------------------------------------- Payout methods */

export async function addPayoutMethod(admin: { id: string }, provider: string, label: string) {
  const p = PAYOUT_PROVIDERS.find((x) => x.value === provider)?.value;
  const text = String(label ?? "").trim();
  const errors: Record<string, string> = {};
  if (!p) errors.provider = "Pick a provider.";
  if (!text) errors.label = "Add a label you'll recognise, e.g. USD account ••4821.";
  else if (text.length > 60) errors.label = "Keep it under 60 characters.";
  else if (/\d{7,}/.test(text.replace(/[\s-]/g, "")))
    errors.label = "Don't enter a full account number. The last 4 digits are enough.";
  if (Object.keys(errors).length) throw new PayoutError("Check the highlighted fields.", errors);
  const method = await db.$transaction(async (tx) => {
    const first = (await tx.payoutMethod.count()) === 0;
    return tx.payoutMethod.create({ data: { provider: p!, label: text, isDefault: first } });
  });
  await audit(admin.id, "payout_method.added", "PayoutMethod", method.id);
  return method;
}

export async function makeDefaultPayoutMethod(admin: { id: string }, id: string) {
  await db.$transaction([
    db.payoutMethod.updateMany({ where: { isDefault: true }, data: { isDefault: false } }),
    db.payoutMethod.update({ where: { id }, data: { isDefault: true } }),
  ]);
  await audit(admin.id, "payout_method.default", "PayoutMethod", id);
}

/** Past payouts keep their own copy of the method name, so removing is always safe. */
export async function removePayoutMethod(admin: { id: string }, id: string) {
  await db.$transaction(async (tx) => {
    const removed = await tx.payoutMethod.delete({ where: { id } });
    if (removed.isDefault) {
      const next = await tx.payoutMethod.findFirst({ orderBy: { createdAt: "asc" } });
      if (next) await tx.payoutMethod.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  await audit(admin.id, "payout_method.removed", "PayoutMethod", id);
}
