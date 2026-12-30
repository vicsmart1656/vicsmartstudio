import "server-only";
import { audit, TERMS_VERSION } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { notify, notifyStudio } from "@/lib/notifications";
import { newOrderCode } from "@/lib/orders";
import type { OrderSnapshot } from "@/lib/order-status";
import { siteUrl } from "@/lib/paystack";
import type { OfferStatus } from "@/generated/prisma/client";

/* ----------------------------------------------------------------- Views */

export type OfferView = {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  deliveryDays: number;
  revisions: number;
  priceCents: number;
  currency: string;
  serviceTitle: string;
  /** EXPIRED is derived: a pending offer past its expiry date. */
  status: OfferStatus | "EXPIRED";
  expiresAt: string;
  orderId: string | null;
  orderCode: string | null;
  /** True once the order made from this offer has been paid. */
  paid: boolean;
  updatedAt: string;
};

export const offerInclude = {
  service: { select: { title: true } },
  order: { select: { orderCode: true, paymentStatus: true } },
} as const;

type OfferRow = {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  deliveryDays: number;
  revisions: number;
  priceCents: number;
  currency: string;
  status: OfferStatus;
  expiresAt: Date;
  orderId: string | null;
  updatedAt: Date;
  service: { title: string };
  order: { orderCode: string; paymentStatus: string } | null;
};

export function toOfferView(o: OfferRow): OfferView {
  return {
    id: o.id,
    title: o.title,
    description: o.description,
    deliverables: o.deliverables,
    deliveryDays: o.deliveryDays,
    revisions: o.revisions,
    priceCents: o.priceCents,
    currency: o.currency,
    serviceTitle: o.service.title,
    status: o.status === "PENDING" && o.expiresAt <= new Date() ? "EXPIRED" : o.status,
    expiresAt: o.expiresAt.toISOString(),
    orderId: o.orderId,
    orderCode: o.order?.orderCode ?? null,
    paid: o.order?.paymentStatus === "PAID",
    updatedAt: o.updatedAt.toISOString(),
  };
}

/** Offers in a thread changed since `after` (polling keeps cards current on both sides). */
export async function offerUpdates(conversationId: string, after: Date) {
  const rows = await db.customOffer.findMany({
    where: { message: { conversationId }, updatedAt: { gt: after } },
    include: offerInclude,
  });
  return rows.map((o) => ({ messageId: o.messageId, offer: toOfferView(o) }));
}

/* ------------------------------------------------------------- Validation */

export const CURRENCIES = ["USD", "NGN"] as const;

export type OfferInput = {
  serviceId: string;
  /** Optional: one of the service's packages, whose deliverables the offer copies. */
  packageId: string;
  description: string;
  deliveryDays: string;
  revisions: string;
  price: string;
  currency: string;
  validDays: string;
};

export class OfferError extends Error {
  constructor(
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

function parseOffer(input: OfferInput) {
  const errors: Record<string, string> = {};
  const description = String(input.description ?? "")
    .trim()
    .slice(0, 4000);
  const int = (v: string) => (/^\d+$/.test(String(v ?? "").trim()) ? Number(v) : NaN);
  const deliveryDays = int(input.deliveryDays);
  // Revisions are optional: blank means none.
  const revisions = String(input.revisions ?? "").trim() ? int(input.revisions) : 0;
  const validDays = int(input.validDays);
  const priceText = String(input.price ?? "")
    .trim()
    .replace(/,/g, "");
  const priceCents = /^\d+(\.\d{1,2})?$/.test(priceText)
    ? Math.round(Number(priceText) * 100)
    : NaN;
  const currency = String(input.currency ?? "");

  if (!description) errors.description = "Describe what the offer covers.";
  if (!(deliveryDays >= 1 && deliveryDays <= 365)) errors.deliveryDays = "1 to 365 days.";
  if (!(revisions >= 0 && revisions <= 20)) errors.revisions = "0 to 20 revisions.";
  if (!(validDays >= 1 && validDays <= 30)) errors.validDays = "1 to 30 days.";
  if (!(priceCents >= 100)) errors.price = "Enter a price of at least 1.00.";
  else if (priceCents > 100_000_000) errors.price = "That price is too high.";
  if (!CURRENCIES.includes(currency as (typeof CURRENCIES)[number]))
    errors.currency = "Pick a currency.";
  if (!input.serviceId) errors.serviceId = "Pick the service this is for.";

  if (Object.keys(errors).length) throw new OfferError("Check the highlighted fields.", errors);
  return {
    description,
    deliveryDays,
    revisions,
    priceCents,
    currency,
    expiresAt: new Date(Date.now() + validDays * 86_400_000),
  };
}

/* ---------------------------------------------------------------- Actions */

/** Victor sends an offer: a message in the client's thread carrying the offer card. */
export async function createOffer(
  conversationId: string,
  admin: { id: string },
  input: OfferInput,
) {
  const data = parseOffer(input);
  const convo = await db.conversation.findUniqueOrThrow({
    where: { id: conversationId },
    select: { clientId: true },
  });
  const service = await db.service.findFirst({
    where: { id: String(input.serviceId), status: { not: "ARCHIVED" } },
    select: { id: true, title: true },
  });
  if (!service)
    throw new OfferError("Check the highlighted fields.", { serviceId: "Pick a service." });
  const pkg = input.packageId
    ? await db.servicePackage.findFirst({
        where: { id: String(input.packageId), serviceId: service.id, isActive: true },
        select: { title: true, deliverables: true },
      })
    : null;
  if (input.packageId && !pkg)
    throw new OfferError("Check the highlighted fields.", { packageId: "Pick a package." });
  // The offer is named after its service, or after the package it's based on.
  const title = pkg ? `${pkg.title} package` : service.title;
  const deliverables = pkg?.deliverables ?? [];

  const now = new Date();
  const message = await db.$transaction(async (tx) => {
    const m = await tx.message.create({
      data: {
        conversationId,
        senderId: admin.id,
        fromStudio: true,
        offer: {
          create: { ...data, title, deliverables, clientId: convo.clientId, serviceId: service.id },
        },
      },
      include: {
        attachments: { where: { status: "READY" } },
        offer: { include: offerInclude },
      },
    });
    await tx.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: now, studioLastReadAt: now },
    });
    return m;
  });
  await audit(admin.id, "offer.sent", "CustomOffer", message.offer!.id, {
    priceCents: data.priceCents,
    currency: data.currency,
  });

  const price = formatMoney(data.priceCents, data.currency);
  await notify(convo.clientId, {
    type: "offer.sent",
    title: "Victor sent you a custom offer",
    body: `${title} · ${price} · ${data.deliveryDays}-day delivery`,
    href: "/portal/messages",
    email: {
      subject: `Custom offer from Victor: ${title}`,
      text: `Victor sent you a custom offer.\n\n${title}\n${price}, ${data.deliveryDays}-day delivery, ${data.revisions} revision${data.revisions === 1 ? "" : "s"}.\n\nReview it and accept here: ${siteUrl("/portal/messages")}\n\nThe offer is open until ${data.expiresAt.toDateString()}.\n\n— VicSmart Studio`,
    },
  });
  return message;
}

/**
 * Client accepts: create the order at the offer's exact price and scope
 * (status PENDING_PAYMENT). Accepting twice returns the same order, so a
 * client who abandoned payment can come back and pay.
 */
export async function acceptOffer(offerId: string, client: { id: string; name: string }) {
  const { order, fresh } = await db.$transaction(async (tx) => {
    const offer = await tx.customOffer.findFirst({
      where: { id: offerId, clientId: client.id },
      include: { service: true, order: true },
    });
    if (!offer) throw new OfferError("This offer isn't available.");
    if (offer.status === "ACCEPTED" && offer.order) return { order: offer.order, fresh: false };
    if (offer.status === "DECLINED") throw new OfferError("You declined this offer.");
    if (offer.status === "WITHDRAWN") throw new OfferError("Victor withdrew this offer.");
    if (offer.expiresAt <= new Date())
      throw new OfferError("This offer has expired. Ask Victor to send a new one.");

    const snapshot: OrderSnapshot = {
      serviceTitle: offer.service.title,
      serviceSlug: offer.service.slug,
      billing: "ONE_TIME",
      custom: true,
      packageTier: null,
      packageTitle: offer.title,
      packageDescription: offer.description,
      priceCents: offer.priceCents,
      currency: offer.currency,
      deliveryValue: offer.deliveryDays,
      deliveryUnit: "DAYS",
      revisionLimit: offer.revisions,
      deliverables: offer.deliverables,
      termsVersion: TERMS_VERSION,
    };
    const created = await tx.order.create({
      data: {
        orderCode: await newOrderCode(tx),
        clientId: client.id,
        serviceId: offer.serviceId,
        packageId: null,
        priceCents: offer.priceCents,
        currency: offer.currency,
        revisionsAllowed: offer.revisions,
        scopeSnapshot: snapshot,
        // The brief was agreed in chat; keep the offer text as the brief.
        briefData: {
          answers: offer.description
            ? [
                {
                  question: "Agreed scope (custom offer)",
                  answer: offer.description,
                  required: true,
                },
              ]
            : [],
        },
      },
    });
    // Conditional update: two quick clicks can't create two orders.
    const claimed = await tx.customOffer.updateMany({
      where: { id: offer.id, status: "PENDING" },
      data: { status: "ACCEPTED", orderId: created.id, respondedAt: new Date() },
    });
    if (claimed.count !== 1) throw new OfferError("This offer has already been answered.");
    await tx.orderEvent.create({
      data: {
        orderId: created.id,
        actorId: client.id,
        eventType: "order.created",
        metadata: { source: "custom_offer" },
      },
    });
    return { order: created, fresh: true };
  });
  if (fresh) {
    await audit(client.id, "offer.accepted", "CustomOffer", offerId, { order: order.orderCode });
    await notifyStudio({
      type: "offer.accepted",
      title: `${client.name} accepted your offer`,
      body: `${order.orderCode} is waiting for payment.`,
      href: `/admin/orders/${order.id}`,
    });
  }
  return order;
}

export async function declineOffer(offerId: string, client: { id: string; name: string }) {
  const res = await db.customOffer.updateMany({
    where: { id: offerId, clientId: client.id, status: "PENDING", expiresAt: { gt: new Date() } },
    data: { status: "DECLINED", respondedAt: new Date() },
  });
  if (res.count !== 1) throw new OfferError("This offer can't be declined any more.");
  const offer = await db.customOffer.findUniqueOrThrow({
    where: { id: offerId },
    include: offerInclude,
  });
  await audit(client.id, "offer.declined", "CustomOffer", offerId);
  const path = `/admin/messages/${client.id}`;
  await notifyStudio({
    type: "offer.declined",
    title: `${client.name} declined your offer`,
    body: offer.title,
    href: path,
  });
  return toOfferView(offer);
}

export async function withdrawOffer(offerId: string, admin: { id: string }) {
  const res = await db.customOffer.updateMany({
    where: { id: offerId, status: "PENDING" },
    data: { status: "WITHDRAWN", respondedAt: new Date() },
  });
  if (res.count !== 1) throw new OfferError("Only open offers can be withdrawn.");
  await audit(admin.id, "offer.withdrawn", "CustomOffer", offerId);
  const offer = await db.customOffer.findUniqueOrThrow({
    where: { id: offerId },
    include: offerInclude,
  });
  return toOfferView(offer);
}
