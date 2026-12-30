"use server";

import { refresh } from "next/cache";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { notify } from "@/lib/notifications";
import { applyOrderAction, OrderActionError } from "@/lib/orders";
import { requireAdmin } from "@/lib/session";

export type ActionResult = { ok?: boolean; error?: string };

/** Studio-side order changes: send a delivery, or cancel an unpaid order. */
export async function adminOrderAction(
  orderId: string,
  action: "deliver" | "cancel",
  note: string,
  fileIds: string[] = [],
): Promise<ActionResult> {
  const { user } = await requireAdmin();
  const text = note.trim().slice(0, 8000);
  if (action === "deliver" && text.length < 10 && fileIds.length === 0) {
    return {
      error: "Attach the files or add a delivery message (what's included, where to find it).",
    };
  }
  try {
    await applyOrderAction(
      orderId,
      { id: user.id, role: "ADMIN" },
      action,
      text || undefined,
      action === "deliver" ? fileIds : undefined,
    );
  } catch (err) {
    if (err instanceof OrderActionError) return { error: err.message };
    console.error("[admin order action]", err);
    return { error: "Something went wrong. Please try again." };
  }
  refresh();
  return { ok: true };
}

/** Victor's review of the client, once the order is completed. Saving again updates it. */
export async function reviewClient(
  orderId: string,
  rating: number,
  comment: string,
): Promise<ActionResult> {
  const { user } = await requireAdmin();
  const stars = Number(rating);
  const text = String(comment ?? "").trim();
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: "Pick 1 to 5 stars." };
  if (text.length < 10) return { error: "Write a sentence or two about working with them." };
  if (text.length > 1000) return { error: "Keep the review under 1,000 characters." };
  const order = await db.order.findUnique({
    where: { id: String(orderId) },
    select: { id: true, clientId: true, status: true, orderCode: true, review: true },
  });
  if (!order) return { error: "Order not found." };
  if (order.status !== "COMPLETED")
    return { error: "You can review a client once the order is completed." };
  await db.clientReview.upsert({
    where: { orderId: order.id },
    update: { rating: stars, comment: text },
    create: { orderId: order.id, clientId: order.clientId, rating: stars, comment: text },
  });
  await audit(user.id, order.review ? "review.updated" : "review.created", "Order", order.id, {
    rating: stars,
  });
  if (!order.review) {
    await notify(order.clientId, {
      type: "review.received",
      title: "Victor left you a review",
      body: `For order ${order.orderCode}. See it on your profile.`,
      href: "/portal/profile",
    });
  }
  refresh();
  return { ok: true };
}
