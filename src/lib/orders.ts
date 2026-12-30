import "server-only";
import { randomInt } from "node:crypto";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { attachable, FileError } from "@/lib/files";
import { chargeFor } from "@/lib/exchange";
import { formatMoney } from "@/lib/format";
import { notify, notifyStudio } from "@/lib/notifications";
import type { OrderSnapshot, OrderStatus } from "@/lib/order-status";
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
 * Paystack rejects reserved domains such as the seeded demo accounts'
 * "@vicsmart.test". With a test key only, swap those for an example.com
 * address so the demo accounts can try the real test checkout.
 */
function paystackEmail(email: string) {
  const testKey = process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_");
  if (testKey && /\.test$/i.test(email)) return `${email.split("@")[0]}@example.com`;
  return email;
}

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
  // Paystack settles in naira: USD prices are charged at Victor's rate.
  const charge = await chargeFor(order.priceCents, order.currency);
  await db.payment.create({
    data: {
      orderId: order.id,
      provider: "PAYSTACK",
      providerRef: reference,
      amountCents: charge.amount,
      currency: charge.currency,
    },
  });
  const tx = await initializeTransaction({
    email: paystackEmail(order.client.email),
    amount: charge.amount,
    currency: charge.currency,
    reference,
    callbackUrl: siteUrl(`/portal/orders/${order.id}?checkout=return`),
    cancelUrl: siteUrl(`/portal/orders/${order.id}?checkout=cancelled`),
    metadata: {
      orderId: order.id,
      orderCode: order.orderCode,
      price: formatMoney(order.priceCents, order.currency),
      ...(charge.ngnPerUsd ? { ngnPerUsd: String(charge.ngnPerUsd) } : {}),
      item: `${order.service.title}${snapshot.packageTitle ? ` · ${snapshot.packageTitle}` : ""}`,
    },
  });
  await event(order.id, null, "checkout.started", {
    provider: "paystack",
    charged: formatMoney(charge.amount, charge.currency),
  });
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
 * page may confirm the same payment too. Amount and currency must match what
 * we asked Paystack to charge (the order's price, converted to naira if it's in USD).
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
      include: { order: true },
    });
    if (!payment) return { kind: "unknown" as const };
    if (payment.status === "PAID") return { kind: "duplicate" as const };
    if (
      input.amountCents !== payment.amountCents ||
      input.currency.toUpperCase() !== payment.currency.toUpperCase()
    ) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      return { kind: "mismatch" as const, orderId: payment.orderId };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "PAID", transactionId: input.transactionId, channel: input.channel },
    });
    const now = new Date();
    // Delivery terms frozen at order time (packages and custom offers alike).
    const terms = payment.order.scopeSnapshot as Pick<
      OrderSnapshot,
      "deliveryValue" | "deliveryUnit"
    >;
    const order = await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paymentStatus: "PAID",
        // Requirements are collected at checkout, so paid orders start straight away (PRD §5).
        status: payment.order.status === "PENDING_PAYMENT" ? "IN_PROGRESS" : payment.order.status,
        dueAt: terms?.deliveryValue
          ? dueDateFrom(now, terms.deliveryValue, terms.deliveryUnit)
          : payment.order.dueAt,
      },
      include: {
        client: { select: { email: true, name: true } },
        service: { select: { title: true } },
      },
    });
    // An order from a custom offer: bump the offer so chat cards show "paid".
    await tx.customOffer.updateMany({ where: { orderId: order.id }, data: { updatedAt: now } });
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
    const path = `/portal/orders/${order.id}`;
    const amount = formatMoney(order.priceCents, order.currency);
    await notify(order.clientId, {
      type: "payment.succeeded",
      title: `Payment received for ${order.orderCode}`,
      body: `${amount} for ${order.service.title}. Victor has your order.`,
      href: path,
      email: {
        subject: `Order ${order.orderCode} confirmed`,
        text: `Hi ${order.client.name.split(" ")[0]},\n\nThanks, your payment of ${amount} for ${order.service.title} went through and Victor has your order.\n\n${order.dueAt ? `Expected delivery: ${order.dueAt.toDateString()}\n\n` : ""}Track it here: ${siteUrl(path)}\n\n— Victor, VicSmart Studio`,
      },
    });
    const adminPath = `/admin/orders/${order.id}`;
    await notifyStudio({
      type: "order.paid",
      title: `New order ${order.orderCode}`,
      body: `${order.client.name} ordered ${order.service.title} (${amount}).`,
      href: adminPath,
      email: {
        subject: `New order ${order.orderCode}: ${order.service.title}`,
        text: `A new paid order is waiting: ${siteUrl(adminPath)}`,
      },
    });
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
  /** Deliveries: uploaded deliverable files for this order. */
  fileIds?: unknown,
) {
  const rule = transitions[action];
  if (rule.by !== actor.role) throw new OrderActionError("You can't do that on this order.");

  let files: string[] = [];
  if (action === "deliver" && fileIds) {
    const owner = await db.order.findUnique({ where: { id: orderId }, select: { clientId: true } });
    if (!owner) throw new OrderActionError("Order not found.");
    try {
      files = await attachable(fileIds, {
        uploaderId: actor.id,
        ownerClientId: owner.clientId,
        kind: "DELIVERABLE",
        orderId,
      });
    } catch (err) {
      if (err instanceof FileError) throw new OrderActionError(err.message);
      throw err;
    }
  }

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
    const evt = await tx.orderEvent.create({
      data: {
        orderId,
        actorId: actor.id,
        eventType: rule.event,
        metadata: note || files.length ? { ...(note && { note }), files: files.length } : undefined,
      },
    });
    if (files.length) {
      await tx.fileAsset.updateMany({
        where: { id: { in: files } },
        data: { orderEventId: evt.id },
      });
    }
    return updated;
  });

  await audit(actor.id, rule.event, "Order", orderId, { status: rule.to });

  const clientPath = `/portal/orders/${order.id}`;
  const adminPath = `/admin/orders/${order.id}`;
  const service = order.service.title;
  if (action === "deliver") {
    await notify(order.clientId, {
      type: "order.delivered",
      title: `Delivery ready for ${order.orderCode}`,
      body: `Victor delivered ${service}. Review it and approve or ask for a revision.`,
      href: clientPath,
      email: {
        subject: `Your delivery for ${order.orderCode} is ready`,
        text: `Victor has delivered ${service}.${note ? `\n\nNote from Victor:\n${note}` : ""}\n\nReview it and approve or ask for a revision: ${siteUrl(clientPath)}\n\n— VicSmart Studio`,
      },
    });
  } else if (action === "cancel") {
    await notify(order.clientId, {
      type: "order.cancelled",
      title: `Order ${order.orderCode} cancelled`,
      body: `The unpaid order for ${service} was cancelled.`,
      href: clientPath,
    });
  } else if (action === "approve") {
    await notifyStudio({
      type: "order.approved",
      title: `${order.orderCode} approved`,
      body: `${order.client.name} approved the delivery for ${service}.`,
      href: adminPath,
      email: {
        subject: `${order.orderCode} approved`,
        text: `${order.client.name} approved the delivery for ${service}. ${siteUrl(adminPath)}`,
      },
    });
  } else if (action === "request_revision") {
    await notifyStudio({
      type: "order.revision_requested",
      title: `Revision requested on ${order.orderCode}`,
      body: note ?? `${order.client.name} asked for a revision on ${service}.`,
      href: adminPath,
      email: {
        subject: `${order.orderCode}: revision requested`,
        text: `${order.client.name} asked for a revision on ${service}.${note ? `\n\n“${note}”` : ""}\n\n${siteUrl(adminPath)}`,
      },
    });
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
