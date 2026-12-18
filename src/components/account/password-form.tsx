"use client";

import { useState } from "react";
import { FormAlert, PasswordField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { addPassword, changePassword } from "./actions";

type Errors = Partial<Record<"current" | "next" | "confirm", string>>;

/**
 * Change password (current password required), or, for accounts made with
 * Google, add one so email sign-in works too.
 */
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    const res = hasPassword
      ? await changePassword({ current, next, confirm, signOutOthers })
      : await addPassword({ next, confirm });
    setBusy(false);
    if (!res.ok) {
      setErrors(res.errors ?? {});
      setStatus({ tone: "error", text: res.error });
      return;
    }
    setErrors({});
    setCurrent("");
    setNext("");
    setConfirm("");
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
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            error={errors.current}
            className="sm:col-span-2"
          />
        )}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={errors.next}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
      </div>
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
          disabled={!next || !confirm || (hasPassword && !current)}
        >
          {hasPassword ? "Update password" : "Add password"}
        </Button>
      </div>
    </form>
  );
}
