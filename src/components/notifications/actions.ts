"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function markAllNotificationsRead() {
  const session = await getSession();
  if (!session) return;
  await db.notification.updateMany({
    where: { userId: session.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  refresh();
}

export type PopupNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

/** The latest notifications for the bell popup. */
export async function recentNotifications(): Promise<PopupNotification[]> {
  const session = await getSession();
  if (!session) return [];
  const rows = await db.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  return rows.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    read: !!n.readAt,
    createdAt: n.createdAt.toISOString(),
  }));
}
