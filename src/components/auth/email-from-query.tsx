"use client";

import { useSearchParams } from "next/navigation";

/** Renders the `?email=` value in bold (it was typed by this user; React escapes it). */
export function EmailFromQuery({ fallback = "your email" }: { fallback?: string }) {
  const email = useSearchParams().get("email");
  return <strong className="font-semibold break-all text-on-surface">{email || fallback}</strong>;
}
