"use client";

import { useEffect } from "react";

/** Fire-and-forget stat ping; survives navigation via sendBeacon. */
export function trackService(slug: string, type: "view" | "click") {
  const url = `/api/services/${encodeURIComponent(slug)}/track?type=${type}`;
  try {
    if (navigator.sendBeacon?.(url)) return;
    void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
  } catch {
    // Stats are best-effort.
  }
}

/** Counts one view per service per browser tab session. */
export function ServiceViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `vs-viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: still count.
    }
    trackService(slug, "view");
  }, [slug]);
  return null;
}
