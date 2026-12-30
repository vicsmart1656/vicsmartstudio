import "server-only";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export type NotifyInput = {
  type: string;
  title: string;
  body?: string;
  /** In-app path to open, e.g. /portal/orders/abc. */
  href?: string;
  /**
   * Repeat events with the same key (e.g. messages in one thread) update the
   * existing unread notification instead of stacking up new ones.
   */
  groupKey?: string;
  /** Also email the user. With a groupKey, only the first unread one emails. */
  email?: { subject: string; text: string };
};

/** Create (or refresh) an in-app notification, and optionally email it. */
export async function notify(userId: string, input: NotifyInput) {
  let isNew = true;
  if (input.groupKey) {
    const open = await db.notification.findFirst({
      where: { userId, groupKey: input.groupKey, readAt: null },
      select: { id: true },
    });
    if (open) {
      isNew = false;
      await db.notification.update({
        where: { id: open.id },
        data: {
          title: input.title,
          body: input.body ?? "",
          href: input.href,
          createdAt: new Date(),
        },
      });
    }
  }
  if (isNew) {
    await db.notification.create({
      data: {
        userId,
        type: input.type,
        title: input.title,
        body: input.body ?? "",
        href: input.href,
        groupKey: input.groupKey,
      },
    });
  }
  if (input.email && isNew) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, emailOrders: true, emailMessages: true, emailOffers: true },
    });
    const category = emailCategory(input.type);
    if (user && (!category || user[category])) {
      await sendEmail({ to: user.email, ...input.email });
    }
  }
}

/**
 * Which email preference a notification type falls under. Null = always sent
 * (payment receipts and anything not covered by a preference).
 */
function emailCategory(type: string): "emailOrders" | "emailMessages" | "emailOffers" | null {
  if (type === "message" || type.startsWith("call.")) return "emailMessages";
  if (type.startsWith("offer.")) return "emailOffers";
  if (type.startsWith("order.")) return "emailOrders";
  return null;
}

/** Notify every admin (the studio is one person today, but accounts are per admin). */
export async function notifyStudio(input: NotifyInput) {
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  await Promise.all(admins.map((a) => notify(a.id, input)));
}

/** Unread counts for the top-bar badges. */
export async function unreadCounts(user: { id: string; role: string }) {
  const notifications = db.notification.count({ where: { userId: user.id, readAt: null } });
  const messages = user.role === "ADMIN" ? studioUnreadThreads() : clientUnreadMessages(user.id);
  const [n, m] = await Promise.all([notifications, messages]);
  return { notifications: n, messages: m };
}

/** Client: messages from the studio since they last read the thread. */
async function clientUnreadMessages(clientId: string) {
  const convo = await db.conversation.findUnique({
    where: { clientId },
    select: { id: true, clientLastReadAt: true },
  });
  if (!convo) return 0;
  return db.message.count({
    where: {
      conversationId: convo.id,
      fromStudio: true,
      ...(convo.clientLastReadAt && { createdAt: { gt: convo.clientLastReadAt } }),
    },
  });
}

/** Studio: number of client threads with something unread. */
async function studioUnreadThreads() {
  const rows = await db.$queryRaw<{ n: bigint }[]>`
    SELECT COUNT(*)::bigint AS n
    FROM conversations c
    WHERE EXISTS (
      SELECT 1 FROM messages m
      WHERE m."conversationId" = c.id
        AND m."fromStudio" = false
        AND (c."studioLastReadAt" IS NULL OR m."createdAt" > c."studioLastReadAt")
    )`;
  return Number(rows[0]?.n ?? 0);
}
