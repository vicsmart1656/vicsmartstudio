"use client";

import { ArrowLeft, RotateCcwKey } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthFooterLinks } from "@/components/auth/auth-shell";
import { FormAlert, PasswordField, TextLink } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

export function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const linkError = params.get("error");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!token || linkError) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert>This reset link is invalid or has expired. Request a new one.</FormAlert>
        <Button size="lg" fullWidth onClick={() => router.push("/forgot-password")}>
          Request a New Link
        </Button>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: typeof errors = {};
    if (password.length < 8) next.password = "Use at least 8 characters.";
    else if (password.length > 128) next.password = "Use 128 characters or fewer.";
    if (confirm !== password) next.confirm = "Passwords don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    setLoading(false);
    if (error) {
      setFormError(
        authErrorMessage(error, "This reset link is invalid or has expired. Request a new one."),
      );
      return;
    }
    router.replace("/login?notice=reset");
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          required
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          icon={<RotateCcwKey />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
          required
        />
        <Button type="submit" size="lg" fullWidth loading={loading}>
          Update Password
        </Button>
      </form>
      <AuthFooterLinks>
        <TextLink href="/login" className="inline-flex items-center gap-1.5">
          <ArrowLeft aria-hidden className="size-4" /> Back to Sign In
        </TextLink>
      </AuthFooterLinks>
    </>
  );
}
