"use server";

import { refresh } from "next/cache";
import { applyOrderAction, OrderActionError } from "@/lib/orders";
import { requireClient } from "@/lib/session";

export type ActionResult = { ok?: boolean; error?: string };

/** Approve a delivery or ask for a revision. Ownership and status are checked in applyOrderAction. */
export async function clientOrderAction(
  orderId: string,
  action: "approve" | "request_revision",
  note: string,
): Promise<ActionResult> {
  const { user } = await requireClient(`/portal/orders/${orderId}`);
  const text = note.trim().slice(0, 4000);
  if (action === "request_revision" && text.length < 10) {
    return { error: "Tell Victor what to change (at least a sentence)." };
  }
  try {
    await applyOrderAction(orderId, { id: user.id, role: "CLIENT" }, action, text || undefined);
  } catch (err) {
    if (err instanceof OrderActionError) return { error: err.message };
    console.error("[order action]", err);
    return { error: "Something went wrong. Please try again." };
  }
  refresh();
  return { ok: true };
}
