"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/form";
import { saveEmailPreferences } from "./actions";

type Prefs = { orders: boolean; messages: boolean; offers: boolean; marketing: boolean };

export type PreferenceCopy = Record<keyof Prefs, { label: string; description: string } | null>;

/** Email switches that save as soon as they change. In-app notifications always appear. */
export function EmailPreferences({ initial, copy }: { initial: Prefs; copy: PreferenceCopy }) {
  const [prefs, setPrefs] = useState(initial);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  async function toggle(key: keyof Prefs, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setStatus({ error: false, text: "Saving…" });
    const res = await saveEmailPreferences(next);
    if (res.ok) {
      setStatus({ error: false, text: "Saved." });
    } else {
      setPrefs(prefs);
      setStatus({ error: true, text: res.error });
    }
  }

  const keys = (Object.keys(copy) as (keyof Prefs)[]).filter((k) => copy[k]);
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col divide-y divide-outline-variant">
        {keys.map((key) => (
          <li key={key} className="py-4 first:pt-0">
            <Switch
              label={copy[key]!.label}
              description={copy[key]!.description}
              checked={prefs[key]}
              onChange={(e) => toggle(key, e.target.checked)}
            />
          </li>
        ))}
      </ul>
      <p
        role="status"
        className={
          status?.error ? "type-body-sm text-error" : "type-body-sm text-on-surface-variant"
        }
      >
        {status?.text ?? " "}
      </p>
    </div>
  );
}
