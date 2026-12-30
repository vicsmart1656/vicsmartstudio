"use client";

import { useState } from "react";
import { Video } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { saveMeetingLink } from "./actions";

/** Studio: the Google Meet link the call buttons in Messages share. */
export function MeetingLinkForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(undefined);
    const res = await saveMeetingLink(value);
    setBusy(false);
    if (!res.ok) return setError(res.errors?.meetingUrl ?? res.error);
    setError(undefined);
    const clean = res.value ?? "";
    setValue(clean);
    setSaved(clean);
    setStatus(res.message);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-1 pl-5 type-body-sm text-on-surface-variant">
        <li>
          Open{" "}
          <a
            href="https://meet.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Google Meet
          </a>
          , choose <strong>New meeting</strong> → <strong>Create a meeting for later</strong>.
        </li>
        <li>Copy the link it gives you and paste it below. You can reuse it for every call.</li>
      </ol>
      <TextField
        label="Google Meet link"
        inputMode="url"
        placeholder="https://meet.google.com/abc-defg-hij"
        leadingIcon={<Video />}
        value={value}
        error={error}
        onChange={(e) => {
          setValue(e.target.value);
          setStatus(undefined);
        }}
        hint="Leave empty to switch the call buttons off."
      />
      {status && <FormAlert tone="success">{status}</FormAlert>}
      <div className="flex justify-end">
        <Button type="submit" loading={busy} disabled={value.trim() === saved}>
          Save link
        </Button>
      </div>
    </form>
  );
}
