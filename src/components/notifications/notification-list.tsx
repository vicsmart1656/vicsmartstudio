import {
  Ban,
  Bell,
  CheckCheck,
  CircleCheck,
  CreditCard,
  MessageSquare,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { EmptyState } from "@/components/orders/order-parts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { markAllNotificationsRead } from "./actions";

const icons: Record<string, typeof Bell> = {
  message: MessageSquare,
  "payment.succeeded": CreditCard,
  "order.paid": ShoppingBag,
  "order.delivered": PackageCheck,
  "order.approved": CircleCheck,
  "order.revision_requested": RotateCcw,
  "order.cancelled": Ban,
};

function ago(date: Date) {
  const mins = Math.round((Date.now() - date.getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDate(date);
}

/** Notification feed (newest first) with "Mark all as read". */
export async function NotificationList({ userId }: { userId: string }) {
  const items = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="type-body-md text-on-surface-variant" aria-live="polite">
          {unread ? `${unread} unread` : "You're all caught up."}
        </p>
        {unread > 0 && (
          <form action={markAllNotificationsRead}>
            <Button
              type="submit"
              variant="ghost"
              leadingIcon={<CheckCheck aria-hidden className="size-4" />}
            >
              Mark all as read
            </Button>
          </form>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState>
          <Bell aria-hidden className="size-6" />
          <p>No notifications yet. Deliveries, messages and payments will show up here.</p>
        </EmptyState>
      ) : (
        <ul className="divide-y divide-outline-variant overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
          {items.map((n) => {
            const Icon = icons[n.type] ?? Bell;
            return (
              <li key={n.id}>
                {/* Plain <a>: the open route marks it read, so it must not be prefetched. */}
                <a
                  href={`/api/notifications/${n.id}/open`}
                  className={cn(
                    "flex items-start gap-4 px-5 py-4 focus-ring transition-colors hover:bg-surface-container-low focus-visible:-outline-offset-2",
                    !n.readAt && "bg-primary-container/10",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full",
                      n.readAt
                        ? "bg-surface-container-low text-on-surface-variant"
                        : "bg-primary-container/50 text-primary",
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={cn("type-title-md text-on-surface", !n.readAt && "font-semibold")}
                    >
                      {n.title}
                      {!n.readAt && <span className="sr-only"> (unread)</span>}
                    </span>
                    {n.body && (
                      <span className="line-clamp-2 type-body-sm text-on-surface-variant">
                        {n.body}
                      </span>
                    )}
                    <span className="type-body-sm text-on-surface-variant">{ago(n.createdAt)}</span>
                  </span>
                  {!n.readAt && (
                    <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
