import "server-only";
import { db } from "@/lib/db";
import { toThread, type ThreadMessage } from "@/lib/messages";
import { notify, notifyStudio } from "@/lib/notifications";
import { offerInclude } from "@/lib/offers";
import { siteUrl } from "@/lib/paystack";

/*
 * Calls happen in Google Meet. The studio saves one Meet link in Account
 * settings; the call buttons in Messages post it to the chat as a call card
 * and let the other side know.
 */

export type CallKind = "VOICE" | "VIDEO";

export class CallError extends Error {}

const MEET_CODE = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

/** Accepts "meet.google.com/abc-defg-hij" with or without https://; returns the clean link, or null. */
export function normalizeMeetLink(raw: string): string | null | "" {
  const v = raw.trim();
  if (!v) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    const code = url.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
    if (url.hostname !== "meet.google.com" || !MEET_CODE.test(code)) return null;
    return `https://meet.google.com/${code}`;
  } catch {
    return null;
  }
}

/** The studio's saved Meet link, if any. */
export async function studioMeetingLink() {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", meetingUrl: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { meetingUrl: true },
  });
  return admin?.meetingUrl ?? null;
}

/**
 * Post a call card in the thread. Pressing the button again within two
 * minutes reuses the card (no duplicate cards or notifications).
 */
export async function startCall(input: {
  conversationId: string;
  sender: { id: string; name: string; role: "ADMIN" | "CLIENT" };
  kind: CallKind;
}): Promise<ThreadMessage> {
  if (input.kind !== "VOICE" && input.kind !== "VIDEO") throw new CallError("Unknown call type.");
  const url = await studioMeetingLink();
  if (!url) {
    throw new CallError(
      input.sender.role === "ADMIN"
        ? "Add your Google Meet link in Account settings first."
        : "Calls aren't set up yet. Send Victor a message instead.",
    );
  }
  const fromStudio = input.sender.role === "ADMIN";
  const include = {
    attachments: { where: { status: "READY" as const } },
    offer: { include: offerInclude },
  };

  const recent = await db.message.findFirst({
    where: {
      conversationId: input.conversationId,
      fromStudio,
      callType: input.kind,
      createdAt: { gt: new Date(Date.now() - 2 * 60_000) },
    },
    orderBy: { createdAt: "desc" },
    include,
  });
  if (recent) return toThread(recent);

  const now = new Date();
  const [message, convo] = await db.$transaction([
    db.message.create({
      data: {
        conversationId: input.conversationId,
        senderId: input.sender.id,
        fromStudio,
        callType: input.kind,
        callUrl: url,
      },
      include,
    }),
    db.conversation.update({
      where: { id: input.conversationId },
      data: {
        lastMessageAt: now,
        ...(fromStudio ? { studioLastReadAt: now } : { clientLastReadAt: now }),
      },
      include: { client: { select: { name: true } } },
    }),
  ]);

  const what = input.kind === "VIDEO" ? "video call" : "voice call";
  if (fromStudio) {
    await notify(convo.clientId, {
      type: "call.started",
      title: `Victor started a ${what}`,
      body: "Open your messages and tap Join to talk on Google Meet.",
      href: "/portal/messages",
      email: {
        subject: `Victor is calling you (${what})`,
        text: `Victor started a ${what} with you.\n\nJoin from your messages: ${siteUrl("/portal/messages")}\nOr open Google Meet directly: ${url}\n\n— VicSmart Studio`,
      },
    });
  } else {
    const path = `/admin/messages/${convo.clientId}`;
    await notifyStudio({
      type: "call.started",
      title: `${convo.client.name} started a ${what}`,
      body: "Join them on Google Meet from the conversation.",
      href: path,
      email: {
        subject: `${convo.client.name} wants a ${what}`,
        text: `${convo.client.name} started a ${what}.\n\nConversation: ${siteUrl(path)}\nGoogle Meet: ${url}`,
      },
    });
  }
  return toThread(message);
}
