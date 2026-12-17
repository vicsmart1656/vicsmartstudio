"use server";

import { refresh } from "next/cache";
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
