import "server-only";
import { randomInt } from "node:crypto";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import type { OrderStatus } from "@/lib/order-status";
import { initializeTransaction, paymentsMode, siteUrl, verifyTransaction } from "@/lib/paystack";
import type { Prisma } from "@/generated/prisma/client";

/* ------------------------------------------------------------------ Codes */

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

/** Short, human-friendly order code, e.g. "VS-7K3QMD". */
export async function newOrderCode(tx: Prisma.TransactionClient) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code =
      "VS-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    if (!(await tx.order.findUnique({ where: { orderCode: code }, select: { id: true } })))
      return code;
  }
  throw new Error("Could not allocate an order code");
}

/* ------------------------------------------------------------- Due dates */

export function dueDateFrom(start: Date, value: number, unit: "HOURS" | "DAYS" | "MONTHS") {
  const d = new Date(start);
  if (unit === "HOURS") d.setHours(d.getHours() + value);
  else if (unit === "DAYS") d.setDate(d.getDate() + value);
  else d.setMonth(d.getMonth() + value);
  return d;
}

/* ------------------------------------------------------------- Checkout */

/**
 * Open a payment for an order and return where to send the client.
 * Paystack: its hosted payment page. Dev without a key: the simulated page.
 */
export async function openCheckout(orderId: string): Promise<string> {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { client: { select: { email: true } }, service: { select: { title: true } } },
  });
  if (order.paymentStatus === "PAID") return `/portal/orders/${order.id}`;
  const snapshot = order.scopeSnapshot as { packageTitle?: string };
  const mode = paymentsMode();

  if (mode === "disabled") throw new Error("PAYMENTS_DISABLED");

  if (mode === "simulated") {
    const payment = await db.payment.create({
      data: {
        orderId: order.id,
        provider: "DEV_SIMULATED",
        providerRef: `sim_${order.id}_${Date.now()}`,
        amountCents: order.priceCents,
        currency: order.currency,
      },
    });
    await event(order.id, null, "checkout.started", { provider: "simulated" });
    return `/portal/checkout/simulate/${payment.id}`;
  }

  // Our own reference, saved before the client leaves, so every callback and
  // webhook can be matched to this payment.
  const reference = `vs_${order.orderCode}_${Date.now().toString(36)}`;
  await db.payment.create({
    data: {
      orderId: order.id,
      provider: "PAYSTACK",
      providerRef: reference,
      amountCents: order.priceCents,
      currency: order.currency,
    },
  });
  const tx = await initializeTransaction({
    email: order.client.email,
    amount: order.priceCents,
    currency: order.currency,
    reference,
    callbackUrl: siteUrl(`/portal/orders/${order.id}?checkout=return`),
    cancelUrl: siteUrl(`/portal/orders/${order.id}?checkout=cancelled`),
    metadata: {
      orderId: order.id,
      orderCode: order.orderCode,
      item: `${order.service.title}${snapshot.packageTitle ? ` · ${snapshot.packageTitle}` : ""}`,
    },
  });
  await event(order.id, null, "checkout.started", { provider: "paystack" });
  return tx.authorization_url;
}

/**
 * Ask Paystack whether a payment went through and record it. Used when the
 * client returns from the payment page (the webhook may not have arrived yet).
 */
export async function confirmPaystackPayment(reference: string) {
  const tx = await verifyTransaction(reference);
  if (tx.status === "success") {
    return markPaymentSucceeded({
      providerRef: tx.reference,
      amountCents: tx.amount,
      currency: tx.currency,
      transactionId: String(tx.id),
      channel: tx.channel,
    });
  }
  if (tx.status === "failed" || tx.status === "abandoned") await markPaymentFailed(tx.reference);
  return tx.status;
}

/**
 * Record a successful payment. Idempotent: webhooks retry, and the return
 * page may confirm the same payment too. Amount and currency must match the order.
 */
export async function markPaymentSucceeded(input: {
  providerRef: string;
  amountCents: number;
  currency: string;
  transactionId?: string | null;
  channel?: string | null;
}) {
  const result = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerRef: input.providerRef },
      include: { order: { include: { package: true } } },
    });
    if (!payment) return { kind: "unknown" as const };
    if (payment.status === "PAID") return { kind: "duplicate" as const };
    if (
      input.amountCents !== payment.order.priceCents ||
      input.currency.toUpperCase() !== payment.order.currency.toUpperCase()
    ) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      return { kind: "mismatch" as const, orderId: payment.orderId };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "PAID", transactionId: input.transactionId, channel: input.channel },
    });
    const now = new Date();
    const pkg = payment.order.package;
    const order = await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paymentStatus: "PAID",
        // Requirements are collected at checkout, so paid orders start straight away (PRD §5).
        status: payment.order.status === "PENDING_PAYMENT" ? "IN_PROGRESS" : payment.order.status,
        dueAt: pkg ? dueDateFrom(now, pkg.deliveryValue, pkg.deliveryUnit) : payment.order.dueAt,
      },
      include: {
        client: { select: { email: true, name: true } },
        service: { select: { title: true } },
      },
    });
    // Distinct timestamps keep the timeline order stable (payment, then work started).
    await tx.orderEvent.createMany({
      data: [
        {
          orderId: order.id,
          eventType: "payment.succeeded",
          source: "payment",
          metadata: { amountCents: input.amountCents },
          createdAt: now,
        },
        {
          orderId: order.id,
          eventType: "order.started",
          source: "system",
          createdAt: new Date(now.getTime() + 1),
        },
      ],
    });
    return { kind: "paid" as const, order };
  });

  if (result.kind === "paid") {
    const { order } = result;
    const url = siteUrl(`/portal/orders/${order.id}`);
    await sendEmail({
      to: order.client.email,
      subject: `Order ${order.orderCode} confirmed`,
      text: `Hi ${order.client.name.split(" ")[0]},\n\nThanks, your payment of ${formatMoney(order.priceCents, order.currency)} for ${order.service.title} went through and Victor has your order.\n\n${order.dueAt ? `Expected delivery: ${order.dueAt.toDateString()}\n\n` : ""}Track it here: ${url}\n\n— Victor, VicSmart Studio`,
    });
    await notifyAdmins(
      `New order ${order.orderCode}: ${order.service.title}`,
      `A new paid order is waiting: ${siteUrl(`/admin/orders/${order.id}`)}`,
    );
  }
  if (result.kind === "mismatch")
    console.error("[payments] amount mismatch for order", result.orderId);
  return result.kind;
}

export async function markPaymentFailed(providerRef: string) {
  const payment = await db.payment.findUnique({ where: { providerRef } });
  if (!payment || payment.status === "PAID") return;
  await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
  await event(payment.orderId, null, "payment.failed");
}

/* ------------------------------------------------------- Status changes */

export type OrderAction = "deliver" | "approve" | "request_revision" | "cancel";

/** Who may do what, from which status. The single source of truth for transitions. */
const transitions: Record<
  OrderAction,
  { by: "ADMIN" | "CLIENT"; from: OrderStatus[]; to: OrderStatus; event: string }
> = {
  deliver: {
    by: "ADMIN",
    from: ["IN_PROGRESS", "REVISION_REQUESTED", "NEEDS_INFORMATION"],
    to: "AWAITING_APPROVAL",
    event: "order.delivered",
  },
  approve: { by: "CLIENT", from: ["AWAITING_APPROVAL"], to: "COMPLETED", event: "order.approved" },
  request_revision: {
    by: "CLIENT",
    from: ["AWAITING_APPROVAL"],
    to: "REVISION_REQUESTED",
    event: "order.revision_requested",
  },
  cancel: { by: "ADMIN", from: ["PENDING_PAYMENT"], to: "CANCELLED", event: "order.cancelled" },
};

export class OrderActionError extends Error {}

export async function applyOrderAction(
  orderId: string,
  actor: { id: string; role: "ADMIN" | "CLIENT" },
  action: OrderAction,
  note?: string,
) {
  const rule = transitions[action];
  if (rule.by !== actor.role) throw new OrderActionError("You can't do that on this order.");

  const order = await db.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id: orderId } });
    // Clients may only act on their own orders (checked here, server-side).
    if (!current || (actor.role === "CLIENT" && current.clientId !== actor.id)) {
      throw new OrderActionError("Order not found.");
    }
    if (!rule.from.includes(current.status)) {
      throw new OrderActionError("This order has moved on. Refresh to see its latest status.");
    }
    if (action === "request_revision" && current.revisionsUsed >= current.revisionsAllowed) {
      throw new OrderActionError(
        "All included revisions have been used. Message Victor to arrange more.",
      );
    }
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: rule.to,
        ...(action === "request_revision" && { revisionsUsed: { increment: 1 } }),
        ...(action === "approve" && { completedAt: new Date() }),
      },
      include: {
        client: { select: { email: true, name: true } },
        service: { select: { title: true } },
      },
    });
    await tx.orderEvent.create({
      data: {
        orderId,
        actorId: actor.id,
        eventType: rule.event,
        metadata: note ? { note } : undefined,
      },
    });
    return updated;
  });

  await audit(actor.id, rule.event, "Order", orderId, { status: rule.to });

  const clientUrl = siteUrl(`/portal/orders/${order.id}`);
  const adminUrl = siteUrl(`/admin/orders/${order.id}`);
  if (action === "deliver") {
    await sendEmail({
      to: order.client.email,
      subject: `Your delivery for ${order.orderCode} is ready`,
      text: `Victor has delivered ${order.service.title}.${note ? `\n\nNote from Victor:\n${note}` : ""}\n\nReview it and approve or ask for a revision: ${clientUrl}\n\n— VicSmart Studio`,
    });
  } else if (action === "approve") {
    await notifyAdmins(
      `${order.orderCode} approved`,
      `${order.client.name} approved the delivery for ${order.service.title}. ${adminUrl}`,
    );
  } else if (action === "request_revision") {
    await notifyAdmins(
      `${order.orderCode}: revision requested`,
      `${order.client.name} asked for a revision on ${order.service.title}.${note ? `\n\n“${note}”` : ""}\n\n${adminUrl}`,
    );
  }
  return order;
}

/* --------------------------------------------------------------- Helpers */

async function event(
  orderId: string,
  actorId: string | null,
  eventType: string,
  metadata?: Record<string, string>,
) {
  await db.orderEvent.create({ data: { orderId, actorId, eventType, metadata } });
}

async function notifyAdmins(subject: string, text: string) {
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { email: true } });
  await Promise.all(admins.map((a) => sendEmail({ to: a.email, subject, text })));
}
