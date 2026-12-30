"use server";

import { redirect } from "next/navigation";
import { audit, TERMS_VERSION } from "@/lib/auth";
import { db } from "@/lib/db";
import { newOrderCode, openCheckout } from "@/lib/orders";
import { requireClient } from "@/lib/session";

export type CheckoutState = { error?: string; fieldErrors?: Record<string, string> };

const TIERS = ["BASIC", "STANDARD", "PREMIUM"] as const;

/**
 * Create the order (status PENDING_PAYMENT, scope frozen in a snapshot) and
 * send the client to payment. Price and scope come from the database, never
 * from the form.
 */
export async function startCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const slug = String(formData.get("slug") ?? "");
  const tier = String(formData.get("tier") ?? "");
  const { user } = await requireClient(
    `/portal/checkout/${encodeURIComponent(slug)}?tier=${encodeURIComponent(tier)}`,
  );

  if (!TIERS.includes(tier as (typeof TIERS)[number])) return { error: "Pick a package first." };

  const service = await db.service.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      packages: { where: { tier: tier as (typeof TIERS)[number], isActive: true } },
      requirements: { orderBy: { sortOrder: "asc" } },
    },
  });
  const pkg = service?.packages[0];
  if (!service || !pkg)
    return {
      error: "This package isn't available any more. Go back to the service and pick again.",
    };

  const fieldErrors: Record<string, string> = {};
  const answers = service.requirements.map((r, i) => {
    const answer = String(formData.get(`req_${i}`) ?? "")
      .trim()
      .slice(0, 4000);
    if (r.required && !answer) fieldErrors[`req_${i}`] = "Please answer this.";
    if (answer && r.type === "MULTIPLE_CHOICE" && !r.options.includes(answer))
      fieldErrors[`req_${i}`] = "Pick one of the options.";
    return { question: r.question, answer, required: r.required };
  });
  if (formData.get("terms") !== "on") fieldErrors.terms = "Please accept the terms to continue.";
  if (Object.keys(fieldErrors).length)
    return { error: "Check the highlighted fields.", fieldErrors };

  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderCode: await newOrderCode(tx),
        clientId: user.id,
        serviceId: service.id,
        packageId: pkg.id,
        priceCents: pkg.priceCents,
        currency: pkg.currency,
        revisionsAllowed: pkg.revisionLimit,
        scopeSnapshot: {
          serviceTitle: service.title,
          serviceSlug: service.slug,
          billing: service.billing,
          packageTier: pkg.tier,
          packageTitle: pkg.title,
          packageDescription: pkg.description,
          priceCents: pkg.priceCents,
          currency: pkg.currency,
          deliveryValue: pkg.deliveryValue,
          deliveryUnit: pkg.deliveryUnit,
          revisionLimit: pkg.revisionLimit,
          deliverables: pkg.deliverables,
          termsVersion: TERMS_VERSION,
        },
        briefData: { answers },
      },
    });
    await tx.orderEvent.create({
      data: { orderId: created.id, actorId: user.id, eventType: "order.created" },
    });
    return created;
  });
  await audit(user.id, "order.created", "Order", order.id, {
    code: order.orderCode,
    tier: pkg.tier,
  });

  let url: string;
  try {
    url = await openCheckout(order.id);
  } catch (err) {
    if (err instanceof Error && ["PAYMENTS_DISABLED", "RATE_MISSING"].includes(err.message)) {
      return {
        error:
          "Online payments aren't switched on yet. Your order is saved; Victor will be in touch.",
      };
    }
    console.error("[checkout]", err);
    redirect(`/portal/orders/${order.id}?checkout=error`);
  }
  redirect(url);
}

/** Retry payment for an order that's still awaiting payment. */
export async function retryPayment(orderId: string) {
  const { user } = await requireClient(`/portal/orders/${orderId}`);
  const order = await db.order.findFirst({
    where: { id: orderId, clientId: user.id, status: "PENDING_PAYMENT" },
  });
  if (!order) redirect(`/portal/orders/${orderId}`);
  let url: string;
  try {
    url = await openCheckout(order.id);
  } catch (err) {
    console.error("[checkout retry]", err);
    redirect(`/portal/orders/${order.id}?checkout=error`);
  }
  redirect(url);
}
