"use client";

import { useState } from "react";
import { FormAlert, PasswordField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/form";
import { addPassword, changePassword, startPasswordChange } from "./actions";

type Errors = Partial<Record<"current" | "next" | "confirm" | "code", string>>;

/**
 * Change password: current password, then a code emailed to the account
 * confirms it. Accounts made with Google can add a password instead.
 */
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /** Set once the confirmation code has been emailed. */
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");

  async function sendCode() {
    setBusy(true);
    setStatus(null);
    const res = await startPasswordChange({ current, next, confirm });
    setBusy(false);
    if (!res.ok) {
      setErrors(res.errors ?? {});
      setStatus({ tone: "error", text: res.error });
      return false;
    }
    setErrors({});
    setCodeSent(true);
    setStatus({ tone: "success", text: res.message ?? "Code sent." });
    return true;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (hasPassword && !codeSent) {
      await sendCode();
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = hasPassword
      ? await changePassword({ current, next, confirm, signOutOthers, code })
      : await addPassword({ next, confirm });
    setBusy(false);
    if (!res.ok) {
      setErrors(res.errors ?? {});
      setStatus({ tone: "error", text: res.error });
      // A wrong current/new password sends them back to fix it.
      if (res.errors && !res.errors.code && Object.keys(res.errors).length) setCodeSent(false);
      return;
    }
    setErrors({});
    setCurrent("");
    setNext("");
    setConfirm("");
    setCode("");
    setCodeSent(false);
    setStatus({ tone: "success", text: res.message ?? "Password updated." });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {!hasPassword && (
        <p className="type-body-md text-on-surface-variant">
          You sign in with Google. Add a password if you&apos;d also like to sign in with your
          email.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {hasPassword && (
          <PasswordField
            label="Current password"
            autoComplete="current-password"
            readOnly={codeSent}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            error={errors.current}
            className="sm:col-span-2"
          />
        )}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          readOnly={codeSent}
          hint="At least 8 characters."
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={errors.next}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          readOnly={codeSent}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
      </div>
      {codeSent && (
        <div className="flex flex-col gap-3 rounded-base bg-surface-container-low p-4">
          <TextField
            label="Confirmation code"
            hint="Check your email inbox (and spam) for the 6-digit code. It expires in 10 minutes."
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            error={errors.code}
            className="max-w-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void sendCode()}>
              Send a new code
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setCodeSent(false);
                setCode("");
                setStatus(null);
              }}
            >
              Change the passwords
            </Button>
          </div>
        </div>
      )}
      {hasPassword && (
        <Checkbox
          label="Sign out of my other devices"
          description="Recommended if you think someone else knows your password."
          checked={signOutOthers}
          onChange={(e) => setSignOutOthers(e.target.checked)}
        />
      )}
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      <div>
        <Button
          type="submit"
          loading={busy}
          disabled={
            !next || !confirm || (hasPassword && (!current || (codeSent && code.length !== 6)))
          }
        >
          {!hasPassword ? "Add password" : codeSent ? "Confirm and update" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
