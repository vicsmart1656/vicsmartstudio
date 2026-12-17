"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { refreshUnread, useUnread } from "@/components/layout/unread-store";
import { cn } from "@/lib/cn";
import { markAllNotificationsRead, recentNotifications, type PopupNotification } from "./actions";
import { ago, iconFor } from "./notification-meta";

/**
 * The bell in the top bar. Opens a popup with the latest notifications;
 * "See all" goes to the full page. Closes on Escape, outside click or navigation.
 */
export function NotificationBell({ href }: { href: string }) {
  // The URL is request data: show a plain link to the page until the popup is ready.
  return (
    <Suspense
      fallback={
        <Link
          href={href}
          aria-label="Notifications"
          className="grid size-10 place-items-center rounded-base text-on-surface-variant focus-ring hover:bg-surface-container-low hover:text-on-surface"
        >
          <Bell aria-hidden className="size-5" />
        </Link>
      }
    >
      <BellPopup href={href} />
    </Suspense>
  );
}

function BellPopup({ href }: { href: string }) {
  const { notifications: unread } = useUnread();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PopupNotification[] | null>(null);
  const [marking, setMarking] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  // Load when opened, and again if a new notification arrives while it's open.
  useEffect(() => {
    if (!open) return;
    let live = true;
    recentNotifications()
      .then((rows) => live && setItems(rows))
      .catch(() => live && setItems((prev) => prev ?? []));
    return () => {
      live = false;
    };
  }, [open, unread]);

  // Close on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  async function markAll() {
    setMarking(true);
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev?.map((n) => ({ ...n, read: true })) ?? prev);
      void refreshUnread();
    } finally {
      setMarking(false);
    }
  }

  const hasUnread = items ? items.some((n) => !n.read) || unread > 0 : unread > 0;

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        title="Notifications"
        className={cn(
          "relative grid size-10 place-items-center rounded-base focus-ring transition-colors hover:bg-surface-container-low hover:text-on-surface",
          open ? "bg-surface-container-low text-on-surface" : "text-on-surface-variant",
        )}
      >
        <Bell aria-hidden className="size-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-error px-1.5 type-label-sm text-on-error tabular-nums"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-2 top-16 z-50 flex max-h-[min(32rem,calc(100dvh-5rem))] animate-fade-in flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
            <h2 className="type-title-md text-on-surface">Notifications</h2>
            {hasUnread && (
              <button
                type="button"
                onClick={markAll}
                disabled={marking}
                className="flex items-center gap-1.5 rounded-sm type-label-md text-primary focus-ring hover:underline disabled:opacity-50"
              >
                {marking ? (
                  <Loader2 aria-hidden className="size-3.5 animate-spin" />
                ) : (
                  <CheckCheck aria-hidden className="size-3.5" />
                )}
                Mark all as read
              </button>
            )}
          </header>

          <div className="flex-1 overflow-y-auto" aria-live="polite">
            {items === null ? (
              <p className="flex items-center justify-center gap-2 px-4 py-10 type-body-sm text-on-surface-variant">
                <Loader2 aria-hidden className="size-4 animate-spin" />
                Loading…
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center type-body-sm text-on-surface-variant">
                <Bell aria-hidden className="size-6" />
                <p>No notifications yet. Deliveries, messages and payments will show up here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {items.map((n) => {
                  const Icon = iconFor(n.type);
                  return (
                    <li key={n.id}>
                      {/* Plain <a>: the open route marks it read, so it must not be prefetched. */}
                      <a
                        href={`/api/notifications/${n.id}/open`}
                        className={cn(
                          "flex items-start gap-3 px-4 py-3 focus-ring transition-colors hover:bg-surface-container-low focus-visible:-outline-offset-2",
                          !n.read && "bg-primary-container/10",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-full",
                            n.read
                              ? "bg-surface-container-low text-on-surface-variant"
                              : "bg-primary-container/50 text-primary",
                          )}
                        >
                          <Icon aria-hidden className="size-4.5" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className={cn(
                              "type-label-lg text-on-surface",
                              !n.read && "font-semibold",
                            )}
                          >
                            {n.title}
                            {!n.read && <span className="sr-only"> (unread)</span>}
                          </span>
                          {n.body && (
                            <span className="line-clamp-2 type-body-sm text-on-surface-variant">
                              {n.body}
                            </span>
                          )}
                          <span className="type-body-sm text-on-surface-variant">
                            {ago(new Date(n.createdAt))}
                          </span>
                        </span>
                        {!n.read && (
                          <span
                            aria-hidden
                            className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                          />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link
            href={href}
            className="border-t border-outline-variant px-4 py-3 text-center type-label-lg text-primary focus-ring hover:bg-surface-container-low focus-visible:-outline-offset-2"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
