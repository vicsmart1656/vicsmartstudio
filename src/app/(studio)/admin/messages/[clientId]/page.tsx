import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MapPin } from "lucide-react";
import { ClientAvatar, HeroBackdrop } from "@/components/clients/profile-parts";
import { Thread } from "@/components/messages/thread";
import { Stars } from "@/components/ui/stars";
import { Card } from "@/components/orders/order-parts";
import { OrderStatusBadge } from "@/components/orders/status-badge";
import { studioMeetingLink } from "@/lib/calls";
import { countryName } from "@/lib/countries";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { conversationFor, markRead, threadMessages } from "@/lib/messages";
import type { OrderSnapshot } from "@/lib/order-status";
import { presenceOf } from "@/lib/presence";
import { requireAdmin } from "@/lib/session";
import {
  pollStudioMessages,
  sendStudioMessage,
  sendStudioOffer,
  startStudioCall,
  withdrawStudioOffer,
} from "../actions";

export const metadata: Metadata = { title: "Conversation · Studio" };

export default function AdminThreadPage({ params }: PageProps<"/admin/messages/[clientId]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/messages"
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All messages
      </Link>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <AdminThread params={params} />
      </Suspense>
    </div>
  );
}

async function AdminThread({ params }: Pick<PageProps<"/admin/messages/[clientId]">, "params">) {
  await requireAdmin();
  const { clientId } = await params;
  const client = await db.user.findFirst({
    where: { id: clientId, role: "CLIENT" },
    include: {
      orders: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!client) notFound();
  const convo = await conversationFor(client.id);
  const [messages, services, meetLink, presence, rating] = await Promise.all([
    threadMessages(convo.id),
    db.service.findMany({
      where: { status: { in: ["ACTIVE", "PAUSED", "DRAFT"] } },
      orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
      select: {
        id: true,
        title: true,
        packages: {
          where: { isActive: true },
          orderBy: { tier: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            priceCents: true,
            currency: true,
            deliveryValue: true,
            deliveryUnit: true,
            revisionLimit: true,
          },
        },
      },
    }),
    studioMeetingLink(),
    presenceOf(client.id),
    db.clientReview
      .aggregate({ where: { clientId: client.id }, _avg: { rating: true }, _count: true })
      .then((r) => ({ average: r._avg.rating ?? 0, count: r._count })),
    markRead(convo.id, "studio"),
  ]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-8">
        <h1 className="type-headline-md text-on-surface">{client.name}</h1>
        <Thread
          initial={messages}
          viewer="studio"
          otherName={client.name}
          placeholder={`Write to ${client.name.split(" ")[0]}`}
          send={sendStudioMessage.bind(null, client.id)}
          poll={pollStudioMessages.bind(null, client.id)}
          uploadTarget={client.id}
          offerActions={{ withdraw: withdrawStudioOffer }}
          offerComposer={{ services, send: sendStudioOffer.bind(null, client.id) }}
          startCall={startStudioCall.bind(null, client.id)}
          callsReady={Boolean(meetLink)}
          callSetupHref="/admin/settings#calls-title"
          presence={presence}
        />
      </div>
      <aside className="flex flex-col gap-6 lg:col-span-4 lg:pt-12">
        <section
          aria-label="Client"
          className="relative overflow-hidden rounded-lg bg-deep-navy text-white shadow-[0_16px_40px_-20px_rgb(29_78_216/0.55)]"
        >
          <HeroBackdrop />
          <div className="relative flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
              <ClientAvatar
                name={client.name}
                image={client.image}
                className="size-14 text-xl ring-2 ring-white/25"
              />
              <div className="flex min-w-0 flex-col">
                <Link
                  href={`/admin/clients/${client.id}`}
                  className="truncate type-title-lg text-white underline-offset-4 focus-ring hover:underline"
                >
                  {client.name}
                </Link>
                <span className="flex items-center gap-1.5 type-body-sm text-white/85">
                  <MapPin aria-hidden className="size-3.5" />
                  {client.country ? countryName(client.country) : "Country not detected yet"}
                </span>
              </div>
            </div>
            <Link
              href={`/admin/clients/${client.id}#reviews`}
              className="flex items-center justify-between gap-3 rounded-base bg-white/10 px-3 py-2.5 ring-1 ring-white/15 focus-ring transition-colors hover:bg-white/15"
            >
              {rating.count ? (
                <span className="flex items-center gap-2">
                  <span className="type-title-md tabular-nums">{rating.average.toFixed(1)}</span>
                  <Stars rating={Math.round(rating.average)} className="size-3.5" />
                </span>
              ) : (
                <span className="type-body-sm text-white/85">No reviews yet</span>
              )}
              <span className="type-label-md text-white/85">
                {rating.count} {rating.count === 1 ? "review" : "reviews"} →
              </span>
            </Link>
            <dl className="type-body-sm">
              <div className="text-white/75">
                <dt className="inline">Client since </dt>
                <dd className="inline">{formatDate(client.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </section>
        <Card title="Orders" className="border-primary/20 bg-primary-container/25">
          {client.orders.length === 0 ? (
            <p className="type-body-sm text-on-surface-variant">No orders yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {client.orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="flex items-start justify-between gap-3 rounded-sm focus-ring hover:text-primary"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate type-label-lg text-on-surface">
                        {(o.scopeSnapshot as OrderSnapshot).serviceTitle}
                      </span>
                      <span className="type-mono-sm text-on-surface-variant">{o.orderCode}</span>
                    </span>
                    <OrderStatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
