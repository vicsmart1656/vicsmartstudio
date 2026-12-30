import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MessageSquare } from "lucide-react";
import { ProfileHero, ReviewList } from "@/components/clients/profile-parts";
import { Card, OrderList } from "@/components/orders/order-parts";
import { ButtonLink } from "@/components/ui/button";
import { clientProfile } from "@/lib/clients";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Client · Studio" };

export default function AdminClientPage({ params }: PageProps<"/admin/clients/[clientId]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Client params={params} />
      </Suspense>
    </div>
  );
}

async function Client({ params }: Pick<PageProps<"/admin/clients/[clientId]">, "params">) {
  await requireAdmin();
  const { clientId } = await params;
  const data = await clientProfile(clientId);
  if (!data) notFound();
  const [orders, spent] = await Promise.all([
    db.order.findMany({
      where: { clientId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.order.groupBy({
      by: ["currency"],
      where: { clientId, paymentStatus: "PAID" },
      _sum: { priceCents: true },
    }),
  ]);

  return (
    <>
      <Link
        href="/admin/messages"
        className="flex items-center gap-1 self-start type-label-lg text-on-surface-variant hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Messages
      </Link>
      <ProfileHero
        data={data}
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink
              href={`/admin/messages/${clientId}`}
              variant="inverse"
              leadingIcon={<MessageSquare aria-hidden className="size-4" />}
            >
              Message
            </ButtonLink>
            <ButtonLink
              href={`mailto:${data.user.email}`}
              className="border border-white/40 bg-white/10 text-white hover:bg-white/20"
              leadingIcon={<Mail aria-hidden className="size-4" />}
            >
              Email
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="reviews" className="flex flex-col gap-3">
          <h2 id="reviews" className="type-title-lg text-on-surface">
            Your reviews of {data.user.name.split(" ")[0]}
            {data.reviews.length > 0 && (
              <span className="text-on-surface-variant">
                {" "}
                · {data.average!.toFixed(1)} average, {data.reviews.length} total
              </span>
            )}
          </h2>
          <ReviewList
            reviews={data.reviews}
            orderHref={(id) => `/admin/orders/${id}`}
            empty="No reviews yet. You can review a client from any completed order."
          />
        </section>
        <Card title="At a glance">
          <dl className="grid grid-cols-2 gap-4 type-body-sm">
            <div className="flex flex-col gap-0.5">
              <dt className="text-on-surface-variant">Orders</dt>
              <dd className="type-headline-sm text-on-surface tabular-nums">{orders.length}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-on-surface-variant">Completed</dt>
              <dd className="type-headline-sm text-on-surface tabular-nums">{data.completed}</dd>
            </div>
            <div className="col-span-2 flex flex-col gap-0.5">
              <dt className="text-on-surface-variant">Total paid</dt>
              <dd className="type-headline-sm text-on-surface tabular-nums">
                {spent.length
                  ? spent.map((s) => formatMoney(s._sum.priceCents ?? 0, s.currency)).join(" + ")
                  : "–"}
              </dd>
            </div>
            <div className="col-span-2 flex flex-col gap-0.5">
              <dt className="text-on-surface-variant">Email</dt>
              <dd className="break-all text-on-surface">{data.user.email}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <section aria-labelledby="orders" className="flex flex-col gap-3">
        <h2 id="orders" className="type-title-lg text-on-surface">
          Orders
        </h2>
        {orders.length ? (
          <OrderList orders={orders} hrefBase="/admin/orders" />
        ) : (
          <p className="rounded-lg border border-white/80 glass px-6 py-10 text-center type-body-md text-on-surface-variant">
            No orders yet.
          </p>
        )}
      </section>
    </>
  );
}
