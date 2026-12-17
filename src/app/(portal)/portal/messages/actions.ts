"use server";

import {
  conversationFor,
  findConversation,
  markRead,
  sendMessage,
  threadMessages,
} from "@/lib/messages";
import { requireClient } from "@/lib/session";

export async function sendClientMessage(body: string) {
  const { user } = await requireClient("/portal/messages");
  if (typeof body !== "string" || !body.trim()) return { error: "Write a message first." };
  const convo = await conversationFor(user.id);
  try {
    const message = await sendMessage({
      conversationId: convo.id,
      sender: { id: user.id, name: user.name, role: "CLIENT" },
      body,
    });
    return { message };
  } catch (err) {
    console.error("[message]", err);
    return { error: "Couldn't send. Please try again." };
  }
}

/** Polling: new messages since `after`; also marks the thread read. */
export async function pollClientMessages(after: string | null) {
  const { user } = await requireClient("/portal/messages");
  const convo = await findConversation(user.id);
  if (!convo) return [];
  const since = after ? new Date(after) : undefined;
  const messages = await threadMessages(convo.id, since && !isNaN(+since) ? { after: since } : {});
  if (messages.some((m) => m.fromStudio)) await markRead(convo.id, "client");
  return messages;
}
