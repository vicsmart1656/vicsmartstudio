import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MessageSquare } from "lucide-react";
import {
  BriefAnswers,
  Card,
  DeliveryNote,
  OrderScope,
  OrderTimeline,
} from "@/components/orders/order-parts";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/status-badge";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { briefAnswers, type OrderSnapshot } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";
import { ReviewForm } from "./review-form";
import { CancelOrder, DeliverForm } from "./studio-actions";

export const metadata: Metadata = { title: "Order · Studio" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading order…</p>}>
      <AdminOrder params={params} />
    </Suspense>
  );
}

async function AdminOrder({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      client: { select: { name: true, email: true, createdAt: true } },
      review: true,
      payments: { orderBy: { createdAt: "desc" } },
      events: {
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { name: true } },
          files: { where: { status: "READY" }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
  if (!order) notFound();

  const snapshot = order.scopeSnapshot as OrderSnapshot;
  const delivery = order.events.find((e) => e.eventType === "order.delivered");
  const deliveryNote = (delivery?.metadata as { note?: string } | null)?.note;
  const revisionNote =
    order.status === "REVISION_REQUESTED"
      ? (
          order.events.find((e) => e.eventType === "order.revision_requested")?.metadata as {
            note?: string;
          } | null
        )?.note
      : undefined;
  const canDeliver = ["IN_PROGRESS", "REVISION_REQUESTED", "NEEDS_INFORMATION"].includes(
    order.status,
  );
  const paid = order.payments.find((p) => p.status === "PAID");

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/orders"
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All orders
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="type-mono-sm text-on-surface-variant">
            {order.orderCode} · Ordered {formatDate(order.createdAt, true)}
          </p>
          <h1 className="type-headline-md text-on-surface">{snapshot.serviceTitle}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {revisionNote && (
            <Card title="Revision requested" className="border-warning bg-warning-container/30">
              <p className="type-body-md whitespace-pre-line text-on-surface">{revisionNote}</p>
            </Card>
          )}
          {canDeliver && order.paymentStatus === "PAID" && (
            <DeliverForm orderId={order.id} isRevision={order.status === "REVISION_REQUESTED"} />
          )}
          {delivery && (
            <DeliveryNote note={deliveryNote} at={delivery.createdAt} files={delivery.files} />
          )}
          {order.status === "COMPLETED" && (
            <Card title={order.review ? "Your review of this client" : "Review this client"}>
              <ReviewForm
                orderId={order.id}
                clientName={order.client.name}
                initial={
                  order.review
                    ? { rating: order.review.rating, comment: order.review.comment }
                    : null
                }
              />
            </Card>
          )}
          <BriefAnswers answers={briefAnswers(order.briefData)} />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card title="Client">
            <div className="flex flex-col gap-1">
              <p className="type-title-md text-on-surface">{order.client.name}</p>
              <a
                href={`mailto:${order.client.email}`}
                className="flex items-center gap-1.5 self-start rounded-sm type-body-sm text-primary focus-ring hover:underline"
              >
                <Mail aria-hidden className="size-4" />
                {order.client.email}
              </a>
              <p className="type-body-sm text-on-surface-variant">
                Client since {formatDate(order.client.createdAt)}
              </p>
              <Link
                href={`/admin/messages/${order.clientId}`}
                className="mt-2 flex items-center gap-1.5 self-start rounded-sm type-label-lg text-primary focus-ring hover:underline"
              >
                <MessageSquare aria-hidden className="size-4" />
                Message {order.client.name.split(" ")[0]}
              </Link>
            </div>
          </Card>
          <Card title="Payment">
            <dl className="flex flex-col gap-2 type-body-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Amount</dt>
                <dd className="text-on-surface tabular-nums">
                  {formatMoney(order.priceCents, order.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Status</dt>
                <dd>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </dd>
              </div>
              {paid && (
                <div className="flex justify-between gap-4">
                  <dt className="text-on-surface-variant">Paid via</dt>
                  <dd className="text-right text-on-surface">
                    {paid.provider === "DEV_SIMULATED" ? "Test payment" : "Paystack"}
                    {paid.channel && paid.provider !== "DEV_SIMULATED" && ` · ${paid.channel}`}
                    <span className="block type-mono-sm text-on-surface-variant">
                      {paid.providerRef}
                    </span>
                  </dd>
                </div>
              )}
            </dl>
            {order.status === "PENDING_PAYMENT" && <CancelOrder orderId={order.id} />}
          </Card>
          <OrderScope
            snapshot={snapshot}
            dueAt={order.dueAt}
            revisionsUsed={order.revisionsUsed}
            revisionsAllowed={order.revisionsAllowed}
          />
          <OrderTimeline events={order.events.map((e) => ({ ...e, actorName: e.actor?.name }))} />
        </div>
      </div>
    </div>
  );
}
