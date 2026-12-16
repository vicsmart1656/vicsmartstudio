"use client";

import { Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthDivider } from "@/components/auth/auth-shell";
import { FormAlert, PasswordField } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

export function AdminLoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { data, error } = await authClient.signIn.email({
      email: email.trim(),
      password,
      rememberMe: false,
    });
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error));
      return;
    }
    // 2FA enrolled: the auth client has already redirected to /admin/2fa.
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return;

    // No second factor yet. Only an admin may continue, and only to enrol 2FA.
    const role = data && "user" in data ? (data.user as { role?: string }).role : undefined;
    if (role !== "ADMIN") {
      await authClient.signOut();
      setLoading(false);
      setError("This account doesn't have studio access.");
      return;
    }
    router.replace("/admin/2fa/setup");
  }

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <GoogleButton callbackURL="/admin/dashboard" />
          <AuthDivider>or sign in with studio email</AuthDivider>
        </>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error && <FormAlert>{error}</FormAlert>}
        <TextField
          label="Studio email"
          type="email"
          autoComplete="username"
          placeholder="victor@vicsmart.studio"
          leadingIcon={<Mail />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email || !password}>
          Continue to 2FA Verification
        </Button>
      </form>
      <p className="flex items-center justify-center gap-1.5 border-t border-outline-variant pt-4 type-body-sm text-on-surface-variant">
        <ShieldCheck aria-hidden className="size-4 text-success" />
        Protected by an authenticator app and backup codes
      </p>
    </div>
  );
}
