import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MapPin } from "lucide-react";
import { Thread } from "@/components/messages/thread";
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
  const [messages, services, meetLink, presence] = await Promise.all([
    threadMessages(convo.id),
    db.service.findMany({
      where: { status: { in: ["ACTIVE", "PAUSED", "DRAFT"] } },
      orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
      select: { id: true, title: true },
    }),
    studioMeetingLink(),
    presenceOf(client.id),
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
        <Card title="Client">
          <div className="flex flex-col gap-1 type-body-sm">
            <a
              href={`mailto:${client.email}`}
              className="flex items-center gap-1.5 self-start rounded-sm text-primary focus-ring hover:underline"
            >
              <Mail aria-hidden className="size-4" />
              {client.email}
            </a>
            {client.country && (
              <p className="flex items-center gap-1.5 text-on-surface">
                <MapPin aria-hidden className="size-4 text-on-surface-variant" />
                {countryName(client.country)}
              </p>
            )}
            <p className="text-on-surface-variant">Client since {formatDate(client.createdAt)}</p>
          </div>
        </Card>
        <Card title="Orders">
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
