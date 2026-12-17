import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationList } from "@/components/notifications/notification-list";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">Notifications</h1>
        <p className="type-body-md text-on-surface-variant">
          Deliveries, messages, payments and order updates.
        </p>
      </header>
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Feed />
      </Suspense>
    </div>
  );
}

async function Feed() {
  const { user } = await requireClient("/portal/notifications");
  return <NotificationList userId={user.id} />;
}
