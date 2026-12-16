"use server";

import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { markPaymentFailed, markPaymentSucceeded } from "@/lib/orders";
import { paymentsMode } from "@/lib/paystack";
import { requireClient } from "@/lib/session";

/**
 * Development-only stand-in for the payment provider. Refused unless payments
 * run in "simulated" mode (no key, NODE_ENV=development).
 */
export async function simulatePayment(paymentId: string, outcome: "success" | "fail") {
  if (paymentsMode() !== "simulated") notFound();
  const { user } = await requireClient("/portal/orders");
  const payment = await db.payment.findFirst({
    where: { id: paymentId, provider: "DEV_SIMULATED", order: { clientId: user.id } },
  });
  if (!payment) notFound();

  if (outcome === "success") {
    await markPaymentSucceeded({
      providerRef: payment.providerRef,
      amountCents: payment.amountCents,
      currency: payment.currency,
      transactionId: `sim_txn_${Date.now()}`,
      channel: "test",
    });
    redirect(`/portal/orders/${payment.orderId}?checkout=success`);
  }
  await markPaymentFailed(payment.providerRef);
  redirect(`/portal/orders/${payment.orderId}?checkout=failed`);
}
