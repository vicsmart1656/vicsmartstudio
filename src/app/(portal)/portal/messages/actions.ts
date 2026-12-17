"use server";

import { FileError } from "@/lib/files";
import {
  conversationFor,
  findConversation,
  markRead,
  sendMessage,
  threadMessages,
} from "@/lib/messages";
import { requireClient } from "@/lib/session";

export async function sendClientMessage(body: string, attachmentIds: string[] = []) {
  const { user } = await requireClient("/portal/messages");
  if (typeof body !== "string") return { error: "Write a message first." };
  if (!body.trim() && !attachmentIds.length) return { error: "Write a message or attach a file." };
  const convo = await conversationFor(user.id);
  try {
    const message = await sendMessage({
      conversationId: convo.id,
      sender: { id: user.id, name: user.name, role: "CLIENT" },
      body,
      attachmentIds,
    });
    return { message };
  } catch (err) {
    if (err instanceof FileError) return { error: err.message };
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
