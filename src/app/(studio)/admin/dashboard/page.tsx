import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Eye,
  Layers,
  MessageSquareReply,
  MousePointerClick,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { HeroGlow } from "@/components/ui/hero-glow";
import { OrderStatusBadge } from "@/components/orders/status-badge";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { earnedThisMonth, earningCurrencies } from "@/lib/earnings";
import { formatDate, formatMoney } from "@/lib/format";
import { unreadCounts } from "@/lib/notifications";
import { ACTIVE_STATUSES } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin Dashboard" };

const DAY = 86_400_000;

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { user } = await requireAdmin();
  const [currency] = await earningCurrencies();
  const [month, active, activeRows, threads, unreadNow, rate, traffic, services] =
    await Promise.all([
      earnedThisMonth(currency),
      db.order.aggregate({
        where: { paymentStatus: "PAID", currency, status: { in: ACTIVE_STATUSES } },
        _sum: { priceCents: true },
        _count: true,
      }),
      db.order.findMany({
        where: { status: { in: ACTIVE_STATUSES } },
        orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
        take: 50,
        include: { client: { select: { name: true } }, service: { select: { title: true } } },
      }),
      recentThreads(),
      unreadCounts(user),
      responseRate(),
      db.service.aggregate({ _sum: { viewCount: true, clickCount: true } }),
      db.service.groupBy({ by: ["status"], _count: true }),
    ]);
  const totalActive = await db.order.count({ where: { status: { in: ACTIVE_STATUSES } } });
  // Work Victor has to do comes first (soonest due), then orders waiting on clients.
  const activeList = activeRows
    .toSorted(
      (a, b) => Number(a.status === "AWAITING_APPROVAL") - Number(b.status === "AWAITING_APPROVAL"),
    )
    .slice(0, 5);
  const money = (c: number) => formatMoney(c, currency);
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date());
  const views = traffic._sum.viewCount ?? 0;
  const clicks = traffic._sum.clickCount ?? 0;
  const svc = (s: string) => services.find((x) => x.status === s)?._count ?? 0;
  const now = requestTime();
  // The order Victor has to deliver soonest.
  const nextDue = activeList.find((o) => o.status !== "AWAITING_APPROVAL" && o.dueAt);

  return (
    <div className="flex flex-col gap-6">
      <header className="relative overflow-hidden rounded-xl bg-deep-navy px-6 py-8 text-white shadow-[0_20px_50px_-24px_rgb(29_78_216/0.6)] sm:px-10 sm:py-10">
        <HeroGlow />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-2xl flex-col gap-2">
            <p className="flex items-center gap-2 type-label-lg text-white/80">
              <Sparkles aria-hidden className="size-4" />
              Studio dashboard
            </p>
            <h1 className="type-headline-lg">Welcome back, {user.name.split(" ")[0]}</h1>
            <p className="type-body-lg text-white/90">
              {totalActive
                ? `${totalActive} active ${totalActive === 1 ? "order" : "orders"} · ${unreadNow.messages} unread ${unreadNow.messages === 1 ? "conversation" : "conversations"}`
                : "No active orders right now."}
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {nextDue?.dueAt && (
                <Link
                  href={`/admin/orders/${nextDue.id}`}
                  className="flex w-fit items-center gap-2 rounded-full bg-white/12 px-3 py-1 type-body-sm text-white ring-1 ring-white/20 focus-ring hover:bg-white/20"
                >
                  <CalendarClock aria-hidden className="size-4" />
                  Next delivery: {nextDue.service.title} ·{" "}
                  {nextDue.dueAt.getTime() < now ? "was due" : "due"} {formatDate(nextDue.dueAt)}
                </Link>
              )}
              <p className="flex w-fit items-center gap-2 rounded-full bg-white/12 px-3 py-1 type-body-sm text-white ring-1 ring-white/20">
                <Layers aria-hidden className="size-4" />
                Services: {svc("ACTIVE")} active · {svc("DRAFT")} draft · {svc("PAUSED")} paused
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {unreadNow.messages > 0 ? (
              <ButtonLink
                href="/admin/messages"
                variant="inverse"
                size="lg"
                trailingIcon={<ArrowRight aria-hidden className="size-4" />}
              >
                Reply to messages
              </ButtonLink>
            ) : (
              <ButtonLink
                href="/admin/orders"
                variant="inverse"
                size="lg"
                trailingIcon={<ArrowRight aria-hidden className="size-4" />}
              >
                View orders
              </ButtonLink>
            )}
            <ButtonLink
              href="/admin/services"
              size="lg"
              className="border border-white/40 bg-white/10 text-white hover:bg-white/20 active:bg-white/25"
            >
              Manage services
            </ButtonLink>
          </div>
        </div>
      </header>

      <section aria-labelledby="perf" className="flex flex-col gap-3">
        <h2 id="perf" className="type-title-lg text-on-surface">
          Track your performance
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <Metric
            icon={TrendingUp}
            label={`Earned in ${monthName}`}
            value={money(month.cents)}
            note={`${month.orders} completed`}
            href="/admin/earnings"
          />
          <Metric
            icon={ShoppingBag}
            label="Active orders total"
            value={money(active._sum.priceCents ?? 0)}
            note={`${active._count} paid ${active._count === 1 ? "order" : "orders"}`}
            href="/admin/orders"
          />
          <Metric
            icon={MessageSquareReply}
            label="Response rate"
            value={rate.total ? `${Math.round((rate.answered / rate.total) * 100)}%` : "–"}
            note={rate.total ? "Replied within 24h, last 30 days" : "No client messages in 30 days"}
            href="/admin/messages"
          />
          <Metric
            icon={MousePointerClick}
            label="Service clicks"
            value={clicks.toLocaleString("en-US")}
            note={views ? `${((clicks / views) * 100).toFixed(1)}% of views` : "All time"}
            href="/admin/services"
          />
          <Metric
            icon={Eye}
            label="Service views"
            value={compact(views)}
            note="All time"
            href="/admin/services"
          />
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]">
        <Panel title="Active orders" href="/admin/orders" linkLabel="Manage all orders">
          {activeList.length === 0 ? (
            <Empty>New paid orders will show up here.</Empty>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {activeList.map((o) => {
                const late = o.dueAt && o.dueAt.getTime() < now;
                const toDeliver = o.status !== "AWAITING_APPROVAL";
                return (
                  <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="type-label-md font-mono text-on-surface-variant">
                          #{o.orderCode}
                        </span>
                        <OrderStatusBadge status={o.status} />
                      </div>
                      <span className="truncate type-title-md text-on-surface">
                        {o.service.title}
                      </span>
                      <span
                        className={cn(
                          "flex items-center gap-1 type-body-sm",
                          late && toDeliver ? "text-error" : "text-on-surface-variant",
                        )}
                      >
                        {late && toDeliver && <AlertTriangle aria-hidden className="size-3.5" />}
                        {o.client.name}
                        {o.dueAt &&
                          ` · ${late && toDeliver ? "Overdue since" : "Due"} ${formatDate(o.dueAt)}`}
                      </span>
                    </div>
                    <span className="type-title-md font-mono text-on-surface tabular-nums">
                      {formatMoney(o.priceCents, o.currency)}
                    </span>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className={cn(
                        "rounded-base px-3 py-1.5 type-label-lg focus-ring",
                        toDeliver
                          ? "bg-primary text-on-primary hover:bg-primary-hover"
                          : "border border-outline text-on-surface hover:bg-surface-container-low",
                      )}
                    >
                      {toDeliver ? "Deliver work" : "View order"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Respond to clients" href="/admin/messages" linkLabel="Open messages">
          {threads.length === 0 ? (
            <Empty>When clients message you, the latest conversations appear here.</Empty>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {threads.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/admin/messages/${t.clientId}`}
                    className="flex flex-col gap-1 px-5 py-3.5 focus-ring transition-colors hover:bg-surface-container-low focus-visible:-outline-offset-2"
                  >
                    <span className="flex items-center gap-2">
                      {t.unread && (
                        <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
                      )}
                      <span
                        className={cn(
                          "truncate type-title-md",
                          t.unread ? "text-on-surface" : "text-on-surface-variant",
                        )}
                      >
                        {t.name}
                        {t.unread && <span className="sr-only"> (unread)</span>}
                      </span>
                      <span className="ml-auto shrink-0 type-body-sm text-on-surface-variant">
                        {ago(t.at, now)}
                      </span>
                    </span>
                    <span className="line-clamp-2 type-body-sm text-on-surface-variant">
                      {t.preview}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Data */

/** The time this request is rendered (a server component renders once per request). */
const requestTime = () => Date.now();

async function recentThreads() {
  const threads = await db.conversation.findMany({
    where: { messages: { some: {} } },
    orderBy: { lastMessageAt: "desc" },
    take: 5,
    include: {
      client: { select: { name: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, include: { offer: true } },
    },
  });
  const list = await Promise.all(
    threads.map(async (t) => {
      const unread = await db.message.count({
        where: {
          conversationId: t.id,
          fromStudio: false,
          ...(t.studioLastReadAt && { createdAt: { gt: t.studioLastReadAt } }),
        },
      });
      const m = t.messages[0];
      const preview = m.offer
        ? `${m.fromStudio ? "You sent" : "Offer:"} a custom offer: ${m.offer.title}`
        : m.body
          ? `${m.fromStudio ? "You: " : ""}${m.body}`
          : `${m.fromStudio ? "You sent" : "Sent"} an attachment`;
      return {
        id: t.id,
        clientId: t.clientId,
        name: t.client.name,
        at: m.createdAt,
        preview,
        unread: unread > 0,
      };
    }),
  );
  return list;
}

/**
 * Share of client "turns" in the last 30 days that got a studio reply within 24 hours.
 * A turn starts with a client message the studio hasn't answered yet; turns younger
 * than 24 hours that are still waiting aren't counted against the rate.
 */
async function responseRate() {
  const since = new Date(Date.now() - 30 * DAY);
  const messages = await db.message.findMany({
    where: { createdAt: { gte: since } },
    orderBy: [{ conversationId: "asc" }, { createdAt: "asc" }],
    select: { conversationId: true, fromStudio: true, createdAt: true },
  });
  let total = 0;
  let answered = 0;
  let open: { convo: string; at: number } | null = null;
  const close = (replyAt: number | null) => {
    if (!open) return;
    if (replyAt !== null) {
      total += 1;
      if (replyAt - open.at <= DAY) answered += 1;
    } else if (Date.now() - open.at > DAY) total += 1;
    open = null;
  };
  for (const m of messages) {
    if (open && open.convo !== m.conversationId) close(null);
    if (!m.fromStudio && !open) open = { convo: m.conversationId, at: m.createdAt.getTime() };
    else if (m.fromStudio && open) close(m.createdAt.getTime());
  }
  close(null);
  return { total, answered };
}

/* ------------------------------------------------------------------ UI */

function Metric({
  icon: Icon,
  label,
  value,
  note,
  href,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
  note: string;
  href: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full flex-col gap-1.5 rounded-lg border border-white/80 glass p-4 focus-ring transition-colors hover:border-primary/60"
      >
        <span className="flex items-center justify-between gap-2 type-label-md text-on-surface-variant">
          {label}
          <Icon aria-hidden className="size-4 shrink-0 text-primary" />
        </span>
        <span className="type-headline-sm font-mono text-on-surface tabular-nums">{value}</span>
        <span className="type-body-sm text-on-surface-variant">{note}</span>
      </Link>
    </li>
  );
}

function Panel({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col overflow-hidden rounded-lg border border-white/80 glass">
      <header className="flex items-center justify-between gap-3 border-b border-outline-variant px-5 py-4">
        <h2 className="type-title-lg text-on-surface">{title}</h2>
        <Link
          href={href}
          className="flex items-center gap-1 type-label-lg text-primary hover:underline"
        >
          {linkLabel}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-8 text-center type-body-md text-on-surface-variant">{children}</p>;
}

function compact(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
    n,
  );
}

function ago(date: Date, now: number) {
  const mins = Math.round((now - date.getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(date);
}
