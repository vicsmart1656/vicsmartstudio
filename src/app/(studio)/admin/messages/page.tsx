import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { EmptyState, FilterTabs } from "@/components/orders/order-parts";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Messages · Studio" };

export default function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-lg text-on-surface">Messages</h1>
        <p className="type-body-md text-on-surface-variant">
          Conversations with clients, newest first.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/admin/messages">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "unread" ? "unread" : "all";

  const threads = await db.conversation.findMany({
    where: { messages: { some: {} } },
    orderBy: { lastMessageAt: "desc" },
    take: 200,
    include: {
      client: { select: { id: true, name: true, email: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  // Unread = the client wrote after the studio last read the thread.
  const unreadIds = new Set(
    (
      await Promise.all(
        threads.map(async (t) => {
          const n = await db.message.count({
            where: {
              conversationId: t.id,
              fromStudio: false,
              ...(t.studioLastReadAt && { createdAt: { gt: t.studioLastReadAt } }),
            },
          });
          return n > 0 ? t.id : null;
        }),
      )
    ).filter(Boolean),
  );
  const shown = tab === "unread" ? threads.filter((t) => unreadIds.has(t.id)) : threads;

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs
        label="Messages filter"
        active={tab}
        tabs={[
          { key: "all", label: "All", count: threads.length },
          { key: "unread", label: "Unread", count: unreadIds.size },
        ]}
        hrefFor={(k) => (k === "all" ? "/admin/messages" : "/admin/messages?tab=unread")}
      />
      {shown.length === 0 ? (
        <EmptyState>
          <p>{tab === "unread" ? "You're all caught up." : "No conversations yet."}</p>
        </EmptyState>
      ) : (
        <ul className="divide-y divide-outline-variant overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
          {shown.map((t) => {
            const last = t.messages[0];
            const unread = unreadIds.has(t.id);
            return (
              <li key={t.id}>
                <Link
                  href={`/admin/messages/${t.client.id}`}
                  className="flex items-center gap-4 px-5 py-4 focus-ring transition-colors hover:bg-surface-container-low focus-visible:-outline-offset-2"
                >
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container/50 type-title-md text-primary"
                  >
                    {t.client.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className={cn("type-title-md text-on-surface", unread && "font-semibold")}
                    >
                      {t.client.name}
                      {unread && <span className="sr-only"> (unread)</span>}
                    </span>
                    <span
                      className={cn(
                        "truncate type-body-sm",
                        unread ? "text-on-surface" : "text-on-surface-variant",
                      )}
                    >
                      {last?.fromStudio && "You: "}
                      {last?.body}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="type-body-sm text-on-surface-variant">
                      {formatDate(t.lastMessageAt)}
                    </span>
                    {unread && <span aria-hidden className="size-2.5 rounded-full bg-primary" />}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
