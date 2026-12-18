"use client";

import { useState } from "react";
import { Check, Copy, Download, KeyRound } from "lucide-react";
import { FormAlert, PasswordField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { regenerateBackupCodes } from "./actions";

/** Studio: replace the 2FA backup codes (password required; new codes are shown once). */
export function BackupCodes() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);
  const text = codes?.join("\n") ?? "";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await regenerateBackupCodes(password);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setPassword("");
    setOpen(false);
    setCopied(false);
    setCodes(res.codes);
  }

  function download() {
    const blob = new Blob(
      [`VicSmart Admin backup codes\nEach code works once. Store somewhere safe.\n\n${text}\n`],
      { type: "text/plain" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vicsmart-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (codes) {
    return (
      <div className="flex flex-col gap-3">
        <FormAlert tone="success">
          New backup codes created. Your old ones no longer work. Save these now; they won&apos;t be
          shown again.
        </FormAlert>
        <ul className="grid grid-cols-2 gap-1.5 rounded-md border border-outline-variant bg-surface-container-low p-3 sm:grid-cols-5">
          {codes.map((c) => (
            <li key={c} className="type-mono-sm text-on-surface">
              {c}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={
              copied ? (
                <Check aria-hidden className="size-3.5" />
              ) : (
                <Copy aria-hidden className="size-3.5" />
              )
            }
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Download aria-hidden className="size-3.5" />}
            onClick={download}
          >
            Download
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCodes(null)}>
            I&apos;ve saved them
          </Button>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div>
        <Button
          variant="secondary"
          leadingIcon={<KeyRound aria-hidden className="size-4" />}
          onClick={() => setOpen(true)}
        >
          Create new backup codes
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-md flex-col gap-3">
      <PasswordField
        label="Confirm your password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error ?? undefined}
        autoFocus
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={busy} disabled={!password}>
          Create codes
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => (setOpen(false), setError(null))}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
