"use client";

import { useState } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { SelectField, TextArea, TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { saveProfile } from "./actions";
import { EmailChange } from "./email-change";

export type ProfileValues = {
  name: string;
  channelName: string;
  channelUrl: string;
  niche: string;
  timeZone: string;
  businessName: string;
  styleNotes: string;
  country: string;
};

/**
 * Clients: name, email (changeable) and channel details (`channel`).
 * Studio: name and country (`countries`); no email change here.
 */
export function ProfileForm({
  initial,
  email,
  channel,
  countries,
}: {
  initial: ProfileValues;
  email: string;
  channel?: { niches: readonly string[]; timeZones: string[] };
  countries?: { code: string; name: string }[];
}) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileValues, string>>>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = (Object.keys(values) as (keyof ProfileValues)[]).some(
    (k) => values[k] !== saved[k],
  );

  const field = (key: keyof ProfileValues) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
      setValues((v) => ({ ...v, [key]: e.target.value }));
      setStatus(null);
    },
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    const res = await saveProfile(values);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.errors ?? {});
      setStatus({ tone: "error", text: res.error });
      return;
    }
    setErrors({});
    setSaved(values);
    setStatus({ tone: "success", text: res.message ?? "Saved." });
    authClient.$store.notify("$sessionSignal");
  }

  const zones = channel?.timeZones ?? [];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" maxLength={80} {...field("name")} />
        {countries ? (
          <SelectField
            label="Country"
            hint="Shown next to your name on service pages."
            options={[
              { value: "", label: "Not shown" },
              ...countries.map((c) => ({ value: c.code, label: c.name })),
            ]}
            {...field("country")}
          />
        ) : (
          <EmailChange email={email} />
        )}

        {channel && (
          <>
            <TextField
              label="YouTube channel name"
              optional
              maxLength={100}
              {...field("channelName")}
            />
            <TextField
              label="Channel link"
              optional
              inputMode="url"
              placeholder="youtube.com/@yourchannel"
              hint="A full link or just your @handle."
              maxLength={300}
              {...field("channelUrl")}
            />
            <SelectField
              label="Primary niche"
              optional
              options={[
                { value: "", label: "Not set" },
                ...channel.niches.map((n) => ({ value: n, label: n })),
              ]}
              {...field("niche")}
            />
            <SelectField
              label="Time zone"
              optional
              hint="Used for delivery times and when Victor can reach you."
              options={[
                { value: "", label: "Not set" },
                ...zones.map((z) => ({ value: z, label: z.replaceAll("_", " ") })),
              ]}
              {...field("timeZone")}
            />
            <TextField
              label="Business or organisation name"
              optional
              hint="Shown on receipts if you need it."
              autoComplete="organization"
              maxLength={120}
              className="sm:col-span-2"
              {...field("businessName")}
            />
            <TextArea
              label="Channel style notes"
              optional
              rows={4}
              maxLength={1000}
              hint="Pacing, tone, thumbnail style, things to avoid… Victor reads this before starting work."
              className="sm:col-span-2"
              {...field("styleNotes")}
            />
          </>
        )}
      </div>

      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}

      <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant pt-5">
        <Button
          variant="ghost"
          disabled={!dirty || busy}
          onClick={() => {
            setValues(saved);
            setErrors({});
            setStatus(null);
          }}
        >
          Cancel
        </Button>
        <Button type="submit" loading={busy} disabled={!dirty}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
