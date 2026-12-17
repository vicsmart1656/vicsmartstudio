"use server";

import { db } from "@/lib/db";
import { FileError } from "@/lib/files";
import {
  createOffer,
  offerUpdates,
  OfferError,
  withdrawOffer,
  type OfferInput,
} from "@/lib/offers";
import {
  conversationFor,
  findConversation,
  markRead,
  sendMessage,
  threadMessages,
  toThread,
} from "@/lib/messages";
import { requireAdmin } from "@/lib/session";

async function clientThread(clientId: string) {
  const client = await db.user.findFirst({
    where: { id: clientId, role: "CLIENT" },
    select: { id: true },
  });
  return client ? conversationFor(client.id) : null;
}

export async function sendStudioMessage(
  clientId: string,
  body: string,
  attachmentIds: string[] = [],
) {
  const { user } = await requireAdmin();
  if (typeof body !== "string") return { error: "Write a message first." };
  if (!body.trim() && !attachmentIds.length) return { error: "Write a message or attach a file." };
  const convo = await clientThread(clientId);
  if (!convo) return { error: "This client no longer exists." };
  try {
    const message = await sendMessage({
      conversationId: convo.id,
      sender: { id: user.id, name: user.name, role: "ADMIN" },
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

export async function pollStudioMessages(
  clientId: string,
  after: string | null,
  offersAfter: string | null,
) {
  await requireAdmin();
  const convo = await findConversation(clientId);
  if (!convo) return { messages: [], offers: [] };
  const since = validDate(after);
  const [messages, offers] = await Promise.all([
    threadMessages(convo.id, since ? { after: since } : {}),
    offerUpdates(convo.id, validDate(offersAfter) ?? new Date(0)),
  ]);
  if (messages.some((m) => !m.fromStudio)) await markRead(convo.id, "studio");
  return { messages, offers };
}

export type OfferFormState = { error?: string; fieldErrors?: Record<string, string> };

export async function sendStudioOffer(clientId: string, input: OfferInput) {
  const { user } = await requireAdmin();
  const convo = await clientThread(clientId);
  if (!convo) return { error: "This client no longer exists." };
  try {
    const message = await createOffer(convo.id, user, input);
    return { message: toThread(message) };
  } catch (err) {
    if (err instanceof OfferError) return { error: err.message, fieldErrors: err.fieldErrors };
    console.error("[offer]", err);
    return { error: "Couldn't send the offer. Please try again." };
  }
}

export async function withdrawStudioOffer(offerId: string) {
  const { user } = await requireAdmin();
  try {
    return { offer: await withdrawOffer(String(offerId), user) };
  } catch (err) {
    if (err instanceof OfferError) return { error: err.message };
    console.error("[offer withdraw]", err);
    return { error: "Couldn't withdraw the offer. Please try again." };
  }
}

function validDate(iso: string | null) {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(+d) ? d : undefined;
}
