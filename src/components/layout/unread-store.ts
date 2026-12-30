"use client";

import { useSyncExternalStore } from "react";

/**
 * Unread counts for the top bar, shared by every badge on the page. One poller
 * runs while something is subscribed: on mount, every 30 s while the tab is
 * visible, when the tab becomes visible, and whenever refreshUnread() is called.
 */
export type Unread = { messages: number; notifications: number };

const EMPTY: Unread = { messages: 0, notifications: 0 };
const POLL_MS = 30_000;
let state = EMPTY;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
let inflight: Promise<void> | null = null;

export function refreshUnread() {
  inflight ??= fetch(`/api/me/counts?tz=${encodeURIComponent(browserZone())}`, {
    cache: "no-store",
  })
    .then((r) => (r.ok ? (r.json() as Promise<Unread>) : null))
    .then((next) => {
      if (
        next &&
        (next.messages !== state.messages || next.notifications !== state.notifications)
      ) {
        state = next;
        listeners.forEach((l) => l());
      }
    })
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function onVisible() {
  if (document.visibilityState === "visible") void refreshUnread();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void refreshUnread();
    timer = setInterval(() => document.visibilityState === "visible" && refreshUnread(), POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

export function useUnread() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}

function browserZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
}
