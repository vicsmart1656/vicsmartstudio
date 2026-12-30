"use client";

import { useState } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { saveProfile } from "./actions";
import { EmailChange } from "./email-change";

export type ProfileValues = { name: string; country: string };

/** Name (plus country for the studio); clients can also change their email here. */
export function ProfileForm({
  initial,
  email,
  countries,
  countryHint,
  emailChange = false,
}: {
  initial: ProfileValues;
  email: string;
  /** Studio only: clients' country is detected automatically and can't be changed. */
  countries?: { code: string; name: string }[];
  countryHint?: string;
  emailChange?: boolean;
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

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" maxLength={80} {...field("name")} />
        {countries && (
          <SelectField
            label="Country"
            hint={countryHint}
            autoComplete="country"
            options={[
              { value: "", label: "Not shown" },
              ...countries.map((c) => ({ value: c.code, label: c.name })),
            ]}
            {...field("country")}
          />
        )}
        {emailChange && (
          <div className="sm:col-span-2">
            <EmailChange email={email} />
          </div>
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
