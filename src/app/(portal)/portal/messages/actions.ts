"use server";

import { CallError, startCall, type CallKind } from "@/lib/calls";
import { FileError } from "@/lib/files";
import { acceptOffer, declineOffer, offerUpdates, OfferError } from "@/lib/offers";
import { openCheckout } from "@/lib/orders";
import {
  conversationFor,
  findConversation,
  markRead,
  sendMessage,
  threadMessages,
} from "@/lib/messages";
import { studioPresence } from "@/lib/presence";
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

/** Polling: new messages since `after`, offer changes since `offersAfter`; marks the thread read. */
export async function pollClientMessages(after: string | null, offersAfter: string | null) {
  const { user } = await requireClient("/portal/messages");
  const convo = await findConversation(user.id);
  if (!convo) return { messages: [], offers: [] };
  const since = validDate(after);
  const [messages, offers, presence] = await Promise.all([
    threadMessages(convo.id, since ? { after: since } : {}),
    offerUpdates(convo.id, validDate(offersAfter) ?? new Date(0)),
    studioPresence(),
  ]);
  if (messages.some((m) => m.fromStudio)) await markRead(convo.id, "client");
  return { messages, offers, presence };
}

/** Accept a custom offer: creates the order, then returns where to pay. */
export async function acceptClientOffer(
  offerId: string,
): Promise<{ url?: string; error?: string }> {
  const { user } = await requireClient("/portal/messages");
  let orderId: string;
  try {
    const order = await acceptOffer(String(offerId), user);
    if (order.paymentStatus === "PAID") return { url: `/portal/orders/${order.id}` };
    orderId = order.id;
  } catch (err) {
    if (err instanceof OfferError) return { error: err.message };
    console.error("[offer accept]", err);
    return { error: "Couldn't accept the offer. Please try again." };
  }
  try {
    return { url: await openCheckout(orderId) };
  } catch (err) {
    if (!(err instanceof Error && ["PAYMENTS_DISABLED", "RATE_MISSING"].includes(err.message)))
      console.error("[offer checkout]", err);
    // The order exists; its page explains what happens next and offers a retry.
    return { url: `/portal/orders/${orderId}?checkout=error` };
  }
}

export async function declineClientOffer(offerId: string) {
  const { user } = await requireClient("/portal/messages");
  try {
    return { offer: await declineOffer(String(offerId), user) };
  } catch (err) {
    if (err instanceof OfferError) return { error: err.message };
    console.error("[offer decline]", err);
    return { error: "Couldn't decline the offer. Please try again." };
  }
}

function validDate(iso: string | null) {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(+d) ? d : undefined;
}

/** Call button: post a Google Meet call card and let Victor know. */
export async function startClientCall(kind: CallKind) {
  const { user } = await requireClient("/portal/messages");
  const convo = await conversationFor(user.id);
  try {
    const message = await startCall({
      conversationId: convo.id,
      sender: { id: user.id, name: user.name, role: "CLIENT" },
      kind,
    });
    return { message };
  } catch (err) {
    if (err instanceof CallError) return { error: err.message };
    console.error("[call]", err);
    return { error: "Couldn't start the call. Please try again." };
  }
}
