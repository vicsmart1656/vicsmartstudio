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
