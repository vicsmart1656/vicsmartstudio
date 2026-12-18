"use client";

import { useState } from "react";
import { LogOut, Monitor, Smartphone } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import type { SessionView } from "@/lib/account";
import { formatDate } from "@/lib/format";
import { signOutOtherSessions, signOutSession } from "./actions";

const phone = /iPhone|Android/;
const VISIBLE = 5;

function when(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 5) return "Active now";
  if (mins < 60) return `Active ${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Active ${hours} h ago`;
  return `Last active ${formatDate(new Date(iso))}`;
}

/** Devices signed in to this account, with per-device and "everywhere else" sign-out. */
export function SessionsList({ sessions }: { sessions: SessionView[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const others = sessions.filter((s) => !s.current).length;
  const shown = showAll ? sessions : sessions.slice(0, VISIBLE);

  async function run(key: string, action: () => ReturnType<typeof signOutOtherSessions>) {
    setBusy(key);
    setStatus(null);
    const res = await action();
    setBusy(null);
    setStatus(
      res.ok
        ? { tone: "success", text: res.message ?? "Done." }
        : { tone: "error", text: res.error },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-outline-variant rounded-md border border-outline-variant">
        {shown.map((s) => {
          const Icon = phone.test(s.device) ? Smartphone : Monitor;
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Icon aria-hidden className="size-5 shrink-0 text-on-surface-variant" />
              <div className="min-w-0 flex-1">
                <p className="type-label-lg text-on-surface">
                  {s.device}
                  {s.current && (
                    <span className="ml-2 rounded-full bg-success-container px-2 py-0.5 type-label-md text-on-success-container">
                      This device
                    </span>
                  )}
                </p>
                <p className="type-body-sm text-on-surface-variant">
                  {s.current ? "Active now" : when(s.lastActiveAt)}
                  {s.ipAddress && ` · ${s.ipAddress}`} · Signed in{" "}
                  {formatDate(new Date(s.createdAt))}
                </p>
              </div>
              {!s.current && (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={busy === s.id}
                  disabled={busy !== null}
                  onClick={() => run(s.id, () => signOutSession(s.id))}
                >
                  Sign out
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {sessions.length > VISIBLE && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer" : `Show all ${sessions.length} devices`}
          </Button>
        </div>
      )}
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      {others > 0 && (
        <div>
          <Button
            variant="secondary"
            loading={busy === "all"}
            disabled={busy !== null}
            leadingIcon={<LogOut aria-hidden className="size-4" />}
            onClick={() => run("all", signOutOtherSessions)}
          >
            Sign out of all other devices
          </Button>
        </div>
      )}
    </div>
  );
}
