import "server-only";
import { db } from "@/lib/db";
import { notify, notifyStudio } from "@/lib/notifications";
import { siteUrl } from "@/lib/paystack";

export const MESSAGE_MAX = 5000;
const PAGE = 50;

export type ThreadMessage = {
  id: string;
  body: string;
  fromStudio: boolean;
  createdAt: string;
};

const toThread = (m: { id: string; body: string; fromStudio: boolean; createdAt: Date }) => ({
  id: m.id,
  body: m.body,
  fromStudio: m.fromStudio,
  createdAt: m.createdAt.toISOString(),
});

/** Every client has exactly one thread with the studio, created on first use. */
export async function conversationFor(clientId: string) {
  return db.conversation.upsert({
    where: { clientId },
    update: {},
    create: { clientId },
  });
}

/** Latest messages, oldest first (or only those after `after`, for polling). */
export async function threadMessages(
  conversationId: string,
  opts: { after?: Date; before?: Date } = {},
): Promise<ThreadMessage[]> {
  if (opts.after) {
    const rows = await db.message.findMany({
      where: { conversationId, createdAt: { gt: opts.after } },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return rows.map(toThread);
  }
  const rows = await db.message.findMany({
    where: { conversationId, ...(opts.before && { createdAt: { lt: opts.before } }) },
    orderBy: { createdAt: "desc" },
    take: PAGE,
  });
  return rows.reverse().map(toThread);
}

/** Mark a thread read for one side, and clear its grouped "new message" notification. */
export async function markRead(conversationId: string, side: "client" | "studio") {
  const now = new Date();
  // updateMany: never throws if the thread is gone (e.g. client account deleted).
  await db.conversation.updateMany({
    where: { id: conversationId },
    data: side === "client" ? { clientLastReadAt: now } : { studioLastReadAt: now },
  });
  await db.notification.updateMany({
    where: {
      groupKey: `thread:${conversationId}`,
      readAt: null,
      ...(side === "client"
        ? { user: { conversation: { id: conversationId } } }
        : { user: { role: "ADMIN" } }),
    },
    data: { readAt: now },
  });
}

/** The client's thread if it exists (read-only; polling must not write). */
export function findConversation(clientId: string) {
  return db.conversation.findUnique({ where: { clientId }, select: { id: true } });
}

/** Send a message and let the other side know (in-app, plus one email per unread batch). */
export async function sendMessage(input: {
  conversationId: string;
  sender: { id: string; name: string; role: "ADMIN" | "CLIENT" };
  body: string;
}) {
  const body = input.body.trim().slice(0, MESSAGE_MAX);
  if (!body) throw new Error("EMPTY");
  const fromStudio = input.sender.role === "ADMIN";
  const now = new Date();

  const [message, convo] = await db.$transaction([
    db.message.create({
      data: { conversationId: input.conversationId, senderId: input.sender.id, fromStudio, body },
    }),
    db.conversation.update({
      where: { id: input.conversationId },
      data: {
        lastMessageAt: now,
        // Writing a message means you've read the thread up to now.
        ...(fromStudio ? { studioLastReadAt: now } : { clientLastReadAt: now }),
      },
      include: { client: { select: { id: true, name: true } } },
    }),
  ]);

  const preview = body.length > 140 ? `${body.slice(0, 137)}…` : body;
  const groupKey = `thread:${convo.id}`;
  if (fromStudio) {
    await notify(convo.clientId, {
      type: "message",
      title: "New message from Victor",
      body: preview,
      href: "/portal/messages",
      groupKey,
      email: {
        subject: "New message from Victor",
        text: `Victor sent you a message:\n\n“${preview}”\n\nReply here: ${siteUrl("/portal/messages")}\n\n— VicSmart Studio`,
      },
    });
  } else {
    const path = `/admin/messages/${convo.clientId}`;
    await notifyStudio({
      type: "message",
      title: `New message from ${convo.client.name}`,
      body: preview,
      href: path,
      groupKey,
      email: {
        subject: `New message from ${convo.client.name}`,
        text: `${convo.client.name} wrote:\n\n“${preview}”\n\nReply: ${siteUrl(path)}`,
      },
    });
  }
  return toThread(message);
}
