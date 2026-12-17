"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Loader2, Paperclip, Send } from "lucide-react";
import { FileLink, UploadChip } from "@/components/files/file-chip";
import { useUploads } from "@/components/files/use-uploads";
import { refreshUnread } from "@/components/layout/unread-store";
import { cn } from "@/lib/cn";
import type { ThreadMessage } from "@/lib/messages";
import type { OfferView } from "@/lib/offers";
import { OfferCard, type OfferActions } from "./offer-card";
import { OfferDialog, type OfferComposer } from "./offer-dialog";

export type { ThreadMessage };

type SendResult = { message?: ThreadMessage; error?: string };
type PollResult = {
  messages: ThreadMessage[];
  offers: { messageId: string; offer: OfferView }[];
};

const POLL_MS = 4000;
const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]"'])/g;

/**
 * Chat thread with polling (PRD allows "real-time or polling"). New messages
 * are fetched every few seconds while the tab is visible; the view sticks to
 * the bottom unless the reader has scrolled up.
 */
export function Thread({
  initial,
  viewer,
  otherName,
  placeholder,
  send,
  poll,
  uploadTarget,
  offerActions,
  offerComposer,
}: {
  initial: ThreadMessage[];
  viewer: "client" | "studio";
  otherName: string;
  placeholder: string;
  send: (body: string, attachmentIds: string[]) => Promise<SendResult>;
  poll: (afterIso: string | null, offersAfterIso: string | null) => Promise<PollResult>;
  /** Studio side: the client whose space uploads go to. */
  uploadTarget?: string;
  /** Accept/decline (client) or withdraw (studio) on offer cards. */
  offerActions?: OfferActions;
  /** Studio side: the "Create offer" button and form. */
  offerComposer?: OfferComposer;
}) {
  const uploads = useUploads("message", uploadTarget);
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const latest = useRef(initial.at(-1)?.createdAt ?? null);
  // Offer cards change after they're sent (accepted, declined...): track those separately.
  const offersSeen = useRef(
    initial.reduce<string | null>(
      (max, m) => (m.offer && (!max || m.offer.updatedAt > max) ? m.offer.updatedAt : max),
      null,
    ),
  );

  const updateOffer = useCallback((messageId: string, offer: OfferView) => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, offer } : m)));
    if (!offersSeen.current || offer.updatedAt > offersSeen.current)
      offersSeen.current = offer.updatedAt;
  }, []);

  const merge = useCallback((incoming: ThreadMessage[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      return fresh.length ? [...prev, ...fresh] : prev;
    });
    const last = incoming.at(-1)!.createdAt;
    if (!latest.current || last > latest.current) latest.current = last;
  }, []);

  // Poll while the tab is visible.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const fresh = await poll(latest.current, offersSeen.current);
          merge(fresh.messages);
          for (const u of fresh.offers) updateOffer(u.messageId, u.offer);
          // Polling marks the thread read: update the top-bar badge.
          if (fresh.messages.length) void refreshUnread();
        } catch {
          // Offline or server busy: try again next tick.
        }
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [merge, poll, updateOffer]);

  // Keep the newest message in view unless the reader scrolled up.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function submit() {
    const body = draft.trim();
    if ((!body && !uploads.readyIds.length) || sending) return;
    if (uploads.busy) return setError("Wait for the files to finish uploading.");
    setSending(true);
    setError(undefined);
    try {
      const res = await send(body, uploads.readyIds);
      if (res.error) setError(res.error);
      else if (res.message) {
        stick.current = true;
        merge([res.message]);
        setDraft("");
        uploads.clear();
      }
    } catch {
      setError("Couldn't send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  // Dates and times use the reader's time zone, so they render after hydration.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const mine = (m: ThreadMessage) => (viewer === "studio") === m.fromStudio;

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDragging(false);
        uploads.add(e.dataTransfer.files);
      }}
      className={cn(
        "relative flex h-[calc(100dvh-15rem)] min-h-[440px] flex-col overflow-hidden rounded-md border bg-surface-container-lowest",
        dragging ? "border-primary ring-2 ring-primary/30" : "border-outline-variant",
      )}
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-primary-container/40 type-title-md text-primary">
          Drop files to attach
        </div>
      )}
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-6"
        role="log"
        aria-live="polite"
        aria-label={`Conversation with ${otherName}`}
      >
        {messages.length === 0 && (
          <p className="m-auto max-w-sm text-center type-body-md text-on-surface-variant">
            No messages yet. Say hello, share a brief, or ask a question before you order.
          </p>
        )}
        {messages.map((m, i) => {
          const day = mounted ? dayLabel(m.createdAt) : "";
          const newDay = mounted && (i === 0 || dayLabel(messages[i - 1].createdAt) !== day);
          const own = mine(m);
          const dayChip = newDay && (
            <p className="my-2 self-center rounded-full bg-surface-container-low px-3 py-1 type-label-md text-on-surface-variant">
              {day}
            </p>
          );
          if (m.offer)
            return (
              <Fragment key={m.id}>
                {dayChip}
                <div
                  className={cn(
                    "flex w-full max-w-md flex-col gap-1",
                    own ? "self-end" : "self-start",
                  )}
                >
                  <OfferCard
                    offer={m.offer}
                    viewer={viewer}
                    actions={offerActions}
                    mounted={mounted}
                    onChange={(o) => updateOffer(m.id, o)}
                  />
                  <time
                    dateTime={m.createdAt}
                    className={cn("type-body-sm text-on-surface-variant", own && "text-right")}
                  >
                    {mounted ? timeLabel(m.createdAt) : "\u00a0"}
                  </time>
                </div>
              </Fragment>
            );
          return (
            <Fragment key={m.id}>
              {dayChip}
              <div
                className={cn(
                  "flex max-w-[85%] items-end gap-2 sm:max-w-[70%]",
                  own ? "self-end" : "self-start",
                )}
              >
                {!own && (
                  <span
                    aria-hidden
                    className="mb-6 grid size-7 shrink-0 place-items-center rounded-full bg-deep-navy text-[11px] font-semibold text-white"
                  >
                    {otherName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="flex flex-col gap-1">
                  <div
                    className={cn(
                      "flex flex-col gap-2 rounded-lg px-4 py-2.5 type-body-md break-words whitespace-pre-wrap",
                      own
                        ? "rounded-br-sm bg-primary text-on-primary [&_a]:text-on-primary"
                        : "rounded-bl-sm bg-surface-container-low text-on-surface [&_a]:text-primary",
                    )}
                  >
                    <span className="sr-only">{own ? "You" : otherName}: </span>
                    {m.body && (
                      <span>
                        <Linkified text={m.body} />
                      </span>
                    )}
                    {m.attachments.map((f) =>
                      PREVIEWABLE.has(f.contentType) ? (
                        <a
                          key={f.id}
                          href={`/api/files/${f.id}?inline=1`}
                          target="_blank"
                          rel="noopener"
                          className="block overflow-hidden rounded-base focus-ring"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked file */}
                          <img
                            src={`/api/files/${f.id}?inline=1`}
                            alt={f.name}
                            loading="lazy"
                            onLoad={() => {
                              // Images grow the thread after layout: stay pinned to the bottom.
                              const el = scroller.current;
                              if (el && stick.current) el.scrollTop = el.scrollHeight;
                            }}
                            className="max-h-64 w-auto max-w-full bg-surface-container-high object-contain"
                          />
                        </a>
                      ) : (
                        <FileLink key={f.id} file={f} tone={own ? "inverse" : "default"} />
                      ),
                    )}
                  </div>
                  <time
                    dateTime={m.createdAt}
                    className={cn("type-body-sm text-on-surface-variant", own && "text-right")}
                  >
                    {mounted ? timeLabel(m.createdAt) : "\u00a0"}
                  </time>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-2 border-t border-outline-variant p-3 sm:p-4"
      >
        {error && (
          <p role="alert" className="type-body-sm text-error">
            {error}
          </p>
        )}
        {uploads.items.length > 0 && (
          <ul aria-label="Attachments" className="flex flex-wrap gap-2">
            {uploads.items.map((u) => (
              <UploadChip key={u.localId} {...u} onRemove={() => uploads.remove(u.localId)} />
            ))}
          </ul>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) uploads.add(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => picker.current?.click()}
            aria-label="Attach files"
            title="Attach files"
            className="grid size-11 shrink-0 place-items-center rounded-base border border-outline text-on-surface-variant focus-ring transition-colors hover:bg-surface-container-low hover:text-on-surface"
          >
            <Paperclip aria-hidden className="size-5" />
          </button>
          {offerComposer && (
            <OfferDialog
              composer={offerComposer}
              clientName={otherName}
              onSent={(message) => {
                stick.current = true;
                merge([message]);
              }}
            />
          )}
          <label htmlFor="composer" className="sr-only">
            Message
          </label>
          <textarea
            id="composer"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submit();
              }
            }}
            rows={1}
            maxLength={5000}
            placeholder={placeholder}
            className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-base border border-outline bg-surface-container-lowest px-3 py-2.5 type-body-md text-on-surface focus-ring placeholder:text-on-surface-variant/70"
          />
          <button
            type="submit"
            disabled={(!draft.trim() && !uploads.readyIds.length) || sending || uploads.busy}
            className="flex h-11 items-center gap-2 rounded-base bg-primary px-4 type-label-lg text-on-primary focus-ring transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {sending ? (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            ) : (
              <Send aria-hidden className="size-4" />
            )}
            <span className="hidden sm:inline">Send</span>
            <span className="sr-only sm:hidden">Send</span>
          </button>
        </div>
        <p className="hidden type-body-sm text-on-surface-variant sm:block">
          Enter to send · Shift + Enter for a new line · Drag files here to attach
        </p>
      </form>
    </div>
  );
}

const noop = () => () => {};

/** Images shown as previews in the thread (others appear as download chips). */
const PREVIEWABLE = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]);

function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <a
        key={i}
        href={p}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="underline underline-offset-2"
      >
        {p}
      </a>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
