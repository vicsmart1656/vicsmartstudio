"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { FormAlert, OtpInput, otpDigits } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { finishEmailChange, startEmailChange } from "./actions";

/**
 * Email address with a two-step change: a code goes to the new address, and
 * the change only applies once that code is entered (PRD §7.12 re-verification).
 */
export function EmailChange({ email }: { email: string }) {
  const [step, setStep] = useState<"view" | "enter" | "code">("view");
  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function reset() {
    setStep("view");
    setNewEmail("");
    setCode("");
    setError(null);
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const res = await startEmailChange(newEmail);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setNotice(res.message ?? null);
    setCode("");
    setStep("code");
  }

  async function confirm(value = otpDigits(code)) {
    setBusy(true);
    setError(null);
    const res = await finishEmailChange(newEmail, value);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    authClient.$store.notify("$sessionSignal");
    reset();
    setNotice(`Your email is now ${newEmail.trim().toLowerCase()}.`);
  }

  if (step === "view") {
    return (
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="type-label-lg text-on-surface">Email address</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex min-h-11 flex-1 items-center gap-2 rounded-base border border-outline-variant bg-surface-container-low px-3 type-body-md text-on-surface">
            <Mail aria-hidden className="size-4 text-on-surface-variant" />
            <span className="truncate">{email}</span>
          </span>
          <Button variant="secondary" onClick={() => (setNotice(null), setStep("enter"))}>
            Change email
          </Button>
        </div>
        {notice && <FormAlert tone="success">{notice}</FormAlert>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4 sm:col-span-2">
      <div>
        <p className="type-title-md text-on-surface">Change your email</p>
        <p className="type-body-sm text-on-surface-variant">
          Currently <span className="text-on-surface">{email}</span>. We&apos;ll send a code to the
          new address to make sure it&apos;s yours.
        </p>
      </div>

      {step === "enter" ? (
        // Not a <form>: this sits inside the profile form.
        <div className="flex flex-col gap-3">
          <TextField
            label="New email address"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void send();
              }
            }}
            autoFocus
          />
          {error && <FormAlert>{error}</FormAlert>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => send()} loading={busy} disabled={!newEmail.trim()}>
              Send code
            </Button>
            <Button variant="ghost" onClick={reset} disabled={busy}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notice && <FormAlert tone="info">{notice} It expires in 10 minutes.</FormAlert>}
          <OtpInput
            label="Code from the new inbox"
            value={code}
            onChange={setCode}
            onComplete={(v) => void confirm(v)}
            disabled={busy}
            error={error ?? undefined}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => confirm()}
              loading={busy}
              disabled={otpDigits(code).length !== 6}
            >
              Confirm new email
            </Button>
            <Button variant="ghost" onClick={() => send()} disabled={busy}>
              Resend code
            </Button>
            <Button variant="ghost" onClick={reset} disabled={busy}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
