import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CreditCard, MessageSquare } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import {
  BriefAnswers,
  DeliveryNote,
  OrderScope,
  OrderTimeline,
} from "@/components/orders/order-parts";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/status-badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { briefAnswers, orderStatusMeta, type OrderSnapshot } from "@/lib/order-status";
import { confirmPaystackPayment } from "@/lib/orders";
import { paymentsMode } from "@/lib/paystack";
import { requireClient } from "@/lib/session";
import { retryPayment } from "../../checkout/actions";
import { ReviewActions } from "./review-actions";

export const metadata: Metadata = { title: "Order" };

export default function ClientOrderPage({
  params,
  searchParams,
}: PageProps<"/portal/orders/[id]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading order…</p>}>
      <ClientOrder params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const checkoutNotices = {
  success: {
    tone: "success",
    text: "Payment received. Victor has your order and will start shortly.",
  },
  failed: { tone: "error", text: "The payment didn't go through. You can try again below." },
  cancelled: {
    tone: "info",
    text: "Payment wasn't completed. Your order is saved: pay whenever you're ready.",
  },
  error: {
    tone: "error",
    text: "We couldn't open the payment page. Please try again in a moment.",
  },
} as const;

async function ClientOrder({
  params,
  searchParams,
}: Pick<PageProps<"/portal/orders/[id]">, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { user } = await requireClient(`/portal/orders/${id}`);

  // Back from Paystack: confirm with Paystack straight away (the webhook may lag).
  let checkout = typeof sp.checkout === "string" ? sp.checkout : undefined;
  const reference = typeof sp.reference === "string" ? sp.reference : undefined;
  if (checkout === "return" && reference && paymentsMode() === "paystack") {
    const payment = await db.payment.findFirst({
      where: { providerRef: reference, order: { id, clientId: user.id } },
    });
    if (payment?.status === "PENDING") {
      const result = await confirmPaystackPayment(reference).catch((err) => {
        console.error("[paystack verify]", err);
        return "error";
      });
      checkout = result === "paid" ? "success" : result === "failed" ? "failed" : undefined;
    } else if (payment?.status === "PAID") {
      checkout = "success";
    }
  }

  const order = await db.order.findFirst({
    where: { id, clientId: user.id },
    include: {
      events: {
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { name: true, role: true } },
          files: { where: { status: "READY" }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
  if (!order) notFound();

  const snapshot = order.scopeSnapshot as OrderSnapshot;
  const meta = orderStatusMeta[order.status];
  const delivery = order.events.find((e) => e.eventType === "order.delivered");
  const deliveryNote = (delivery?.metadata as { note?: string } | null)?.note;
  const notice =
    checkout && checkout in checkoutNotices
      ? checkoutNotices[checkout as keyof typeof checkoutNotices]
      : undefined;
  // Clients see "Victor" for studio actions and "You" for their own.
  const actorName = (a: { name: string; role: string } | null) =>
    !a ? null : a.role === "ADMIN" ? "Victor" : "You";

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/portal/orders"
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All orders
      </Link>

      {notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="type-mono-sm text-on-surface-variant">
            {order.orderCode} · Ordered {formatDate(order.createdAt)}
          </p>
          <h1 className="type-headline-md text-on-surface">{snapshot.serviceTitle}</h1>
          <p className="type-body-md text-on-surface-variant">{meta.client}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
          <ButtonLink
            href="/portal/messages"
            variant="secondary"
            size="sm"
            leadingIcon={<MessageSquare aria-hidden className="size-4" />}
          >
            Message Victor
          </ButtonLink>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {order.status === "PENDING_PAYMENT" && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
              <div className="flex flex-col gap-1">
                <h2 className="type-title-lg text-on-surface">Payment needed</h2>
                <p className="type-body-sm text-on-surface-variant">
                  Work starts as soon as payment of {formatMoney(order.priceCents, order.currency)}{" "}
                  goes through.
                </p>
              </div>
              <form action={retryPayment.bind(null, order.id)}>
                <Button type="submit" leadingIcon={<CreditCard aria-hidden className="size-4" />}>
                  Complete payment
                </Button>
              </form>
            </section>
          )}
          {order.status === "AWAITING_APPROVAL" && (
            <ReviewActions
              orderId={order.id}
              revisionsLeft={Math.max(0, order.revisionsAllowed - order.revisionsUsed)}
            />
          )}
          {delivery && order.status !== "PENDING_PAYMENT" && (
            <DeliveryNote note={deliveryNote} at={delivery.createdAt} files={delivery.files} />
          )}
          <BriefAnswers answers={briefAnswers(order.briefData)} />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <OrderScope
            snapshot={snapshot}
            dueAt={order.dueAt}
            revisionsUsed={order.revisionsUsed}
            revisionsAllowed={order.revisionsAllowed}
          />
          <OrderTimeline
            events={order.events
              // Internal plumbing; the client sees "Order placed" / "Payment received".
              .filter((e) => e.eventType !== "checkout.started")
              .map((e) => ({ ...e, actorName: actorName(e.actor) }))}
          />
        </div>
      </div>
    </div>
  );
}
