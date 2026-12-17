"use server";

import { db } from "@/lib/db";
import {
  conversationFor,
  findConversation,
  markRead,
  sendMessage,
  threadMessages,
} from "@/lib/messages";
import { requireAdmin } from "@/lib/session";

async function clientThread(clientId: string) {
  const client = await db.user.findFirst({
    where: { id: clientId, role: "CLIENT" },
    select: { id: true },
  });
  return client ? conversationFor(client.id) : null;
}

export async function sendStudioMessage(clientId: string, body: string) {
  const { user } = await requireAdmin();
  if (typeof body !== "string" || !body.trim()) return { error: "Write a message first." };
  const convo = await clientThread(clientId);
  if (!convo) return { error: "This client no longer exists." };
  try {
    const message = await sendMessage({
      conversationId: convo.id,
      sender: { id: user.id, name: user.name, role: "ADMIN" },
      body,
    });
    return { message };
  } catch (err) {
    console.error("[message]", err);
    return { error: "Couldn't send. Please try again." };
  }
}

export async function pollStudioMessages(clientId: string, after: string | null) {
  await requireAdmin();
  const convo = await findConversation(clientId);
  if (!convo) return [];
  const since = after ? new Date(after) : undefined;
  const messages = await threadMessages(convo.id, since && !isNaN(+since) ? { after: since } : {});
  if (messages.some((m) => !m.fromStudio)) await markRead(convo.id, "studio");
  return messages;
}
