import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import type { OrderSnapshot } from "@/lib/order-status";
import { paymentsMode } from "@/lib/paystack";
import { packageLabel } from "@/lib/services";
import { requireClient } from "@/lib/session";
import { simulatePayment } from "../actions";

export const metadata: Metadata = { title: "Test payment" };

export default function SimulatedPaymentPage({
  params,
}: PageProps<"/portal/checkout/simulate/[paymentId]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <SimulatedPayment params={params} />
    </Suspense>
  );
}

async function SimulatedPayment({
  params,
}: Pick<PageProps<"/portal/checkout/simulate/[paymentId]">, "params">) {
  if (paymentsMode() !== "simulated") notFound();
  const { paymentId } = await params;
  const { user } = await requireClient(`/portal/checkout/simulate/${paymentId}`);
  const payment = await db.payment.findFirst({
    where: { id: paymentId, provider: "DEV_SIMULATED", order: { clientId: user.id } },
    include: { order: true },
  });
  if (!payment) notFound();
  const snapshot = payment.order.scopeSnapshot as OrderSnapshot;
  const done = payment.status !== "PENDING";

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
      <div className="flex flex-col gap-5 rounded-md border-2 border-dashed border-warning bg-surface-container-lowest p-6">
        <p className="flex items-center gap-2 self-start rounded-full bg-warning-container px-3 py-1 type-label-md text-on-warning-container">
          <FlaskConical aria-hidden className="size-4" />
          Test mode: no real money moves
        </p>
        <div className="flex flex-col gap-1">
          <h1 className="type-headline-sm text-on-surface">Test payment</h1>
          <p className="type-body-sm text-on-surface-variant">
            This page stands in for Paystack until payments are switched on. Choose how the payment
            should end.
          </p>
        </div>
        <dl className="flex flex-col gap-2 border-y border-outline-variant py-4 type-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Order</dt>
            <dd className="type-mono-sm text-on-surface">{payment.order.orderCode}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Item</dt>
            <dd className="text-right text-on-surface">
              {snapshot.serviceTitle} · {packageLabel(snapshot.packageTier, snapshot.packageTitle)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Amount</dt>
            <dd className="type-title-md text-on-surface tabular-nums">
              {formatMoney(payment.amountCents, payment.currency)}
            </dd>
          </div>
        </dl>
        {done ? (
          <p className="type-body-md text-on-surface">
            This test payment is already {payment.status === "PAID" ? "paid" : "closed"}.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <form action={simulatePayment.bind(null, payment.id, "success")}>
              <Button type="submit" size="lg" fullWidth>
                Pay {formatMoney(payment.amountCents, payment.currency)} (test)
              </Button>
            </form>
            <form action={simulatePayment.bind(null, payment.id, "fail")}>
              <Button type="submit" variant="secondary" fullWidth>
                Simulate a failed payment
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
