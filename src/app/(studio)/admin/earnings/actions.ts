"use server";

import { refresh } from "next/cache";
import {
  addPayoutMethod,
  makeDefaultPayoutMethod,
  PayoutError,
  recordPayout,
  removePayoutMethod,
  settlePayout,
  type PayoutInput,
} from "@/lib/earnings";
import { requireAdmin } from "@/lib/session";

export type EarningsResult = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

async function run(label: string, fn: (admin: { id: string }) => Promise<unknown>) {
  const { user } = await requireAdmin();
  try {
    await fn(user);
  } catch (err) {
    if (err instanceof PayoutError) return { error: err.message, fieldErrors: err.fieldErrors };
    console.error(`[earnings] ${label}`, err);
    return { error: "Something went wrong. Please try again." };
  }
  refresh();
  return { ok: true };
}

export async function withdrawAction(input: PayoutInput): Promise<EarningsResult> {
  return run("withdraw", (admin) => recordPayout(admin, input));
}

export async function settlePayoutAction(
  payoutId: string,
  to: "SUCCESSFUL" | "CANCELLED",
): Promise<EarningsResult> {
  if (to !== "SUCCESSFUL" && to !== "CANCELLED") return { error: "Unknown action." };
  return run("settle", (admin) => settlePayout(admin, String(payoutId), to));
}

export async function addMethodAction(provider: string, label: string): Promise<EarningsResult> {
  return run("add method", (admin) => addPayoutMethod(admin, provider, label));
}

export async function defaultMethodAction(id: string): Promise<EarningsResult> {
  return run("default method", (admin) => makeDefaultPayoutMethod(admin, String(id)));
}

export async function removeMethodAction(id: string): Promise<EarningsResult> {
  return run("remove method", (admin) => removePayoutMethod(admin, String(id)));
}
