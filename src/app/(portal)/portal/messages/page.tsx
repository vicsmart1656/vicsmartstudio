import type { Metadata } from "next";
import { Suspense } from "react";
import { Thread } from "@/components/messages/thread";
import { conversationFor, markRead, threadMessages } from "@/lib/messages";
import { studioMeetingLink } from "@/lib/calls";
import { studioPresence } from "@/lib/presence";
import { requireClient } from "@/lib/session";
import {
  acceptClientOffer,
  declineClientOffer,
  startClientCall,
  pollClientMessages,
  sendClientMessage,
} from "./actions";

export const metadata: Metadata = { title: "Messages" };

export default function ClientMessagesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden
          className="hidden size-12 place-items-center rounded-full bg-deep-navy type-title-md text-white sm:grid"
        >
          V
        </span>
        <div>
          <h1 className="type-headline-md text-on-surface">Messages</h1>
          <p className="type-body-md text-on-surface-variant">
            Your direct line to Victor for briefs, feedback and questions.
          </p>
        </div>
      </header>
      <Suspense
        fallback={
          <div className="h-[calc(100dvh-15rem)] min-h-[440px] animate-pulse rounded-lg border border-white/80 glass" />
        }
      >
        <ClientThread />
      </Suspense>
    </div>
  );
}

async function ClientThread() {
  const { user } = await requireClient("/portal/messages");
  const convo = await conversationFor(user.id);
  const [messages, meetLink, presence] = await Promise.all([
    threadMessages(convo.id),
    studioMeetingLink(),
    studioPresence(),
    markRead(convo.id, "client"),
  ]);
  return (
    <Thread
      initial={messages}
      viewer="client"
      otherName="Victor"
      placeholder="Write a message to Victor"
      send={sendClientMessage}
      poll={pollClientMessages}
      offerActions={{ accept: acceptClientOffer, decline: declineClientOffer }}
      startCall={startClientCall}
      callsReady={Boolean(meetLink)}
      presence={presence}
    />
  );
}
