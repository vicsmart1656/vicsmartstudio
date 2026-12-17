import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, MessageSquare, ShoppingBag } from "lucide-react";
import { db } from "@/lib/db";
import { unreadCounts } from "@/lib/notifications";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { user } = await requireAdmin();
  const [counts, orderCounts, unread] = await Promise.all([
    db.service.groupBy({ by: ["status"], _count: true }),
    db.order.groupBy({ by: ["status"], _count: true }),
    unreadCounts(user),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const orders = (...s: string[]) =>
    orderCounts.filter((c) => s.includes(c.status)).reduce((n, c) => n + c._count, 0);
  const cards = [
    {
      href: "/admin/orders",
      icon: ShoppingBag,
      title: "Orders",
      line: `${orders("IN_PROGRESS", "REVISION_REQUESTED", "NEEDS_INFORMATION")} to deliver · ${orders("AWAITING_APPROVAL")} with clients · ${orders("COMPLETED")} completed`,
    },
    {
      href: "/admin/messages",
      icon: MessageSquare,
      title: "Messages",
      line: unread.messages
        ? `${unread.messages} ${unread.messages === 1 ? "conversation" : "conversations"} waiting for a reply`
        : "All caught up",
    },
    {
      href: "/admin/services",
      icon: LayoutGrid,
      title: "Services",
      line: `${count("ACTIVE")} active · ${count("DRAFT")} draft · ${count("PAUSED")} paused`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="type-body-md text-on-surface-variant">
          Messages and earnings will appear here as those parts of the studio go live.
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ href, icon: Icon, title, line }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-5 focus-ring transition-colors hover:border-primary"
            >
              <span className="grid size-11 place-items-center rounded-md bg-primary-container/40 text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="type-title-md text-on-surface">{title}</span>
                <span className="type-body-sm text-on-surface-variant">{line}</span>
              </span>
              <ArrowRight
                aria-hidden
                className="size-5 text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
