"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { AuthDivider } from "@/components/auth/auth-shell";
import { FormAlert, PasswordField, TextLink } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

const notices: Record<string, { tone: "success" | "info" | "error"; text: string }> = {
  reset: { tone: "success", text: "Password updated. Sign in with your new password." },
  "signed-out": { tone: "info", text: "You're signed out. See you soon." },
  inactive: { tone: "error", text: "This account is not active. Contact support for help." },
};

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/portal/dashboard";
}

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const notice = notices[params.get("notice") ?? params.get("error") ?? ""];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { data, error } = await authClient.signIn.email({
      email: email.trim(),
      password,
      rememberMe: remember,
    });
    if (error) {
      setLoading(false);
      if (error.code === "EMAIL_NOT_VERIFIED") {
        // A fresh code was sent on this sign-in attempt.
        router.push(
          `/verify-email?email=${encodeURIComponent(email.trim())}&next=${encodeURIComponent(next)}`,
        );
        return;
      }
      setError(authErrorMessage(error));
      return;
    }
    // Admin accounts with 2FA are redirected to /admin/2fa by the auth client.
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return;
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}
      {googleEnabled && (
        <>
          <GoogleButton callbackURL={next} />
          <AuthDivider>or sign in with email</AuthDivider>
        </>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error && <FormAlert>{error}</FormAlert>}
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@channel.com"
          leadingIcon={<Mail />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          labelAction={
            <TextLink href="/forgot-password" className="type-label-md">
              Forgot password?
            </TextLink>
          }
        />
        <Checkbox
          label="Keep me signed in on this device"
          description="Stay signed in for up to 7 days. Turn off on shared computers."
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email || !password}>
          Sign In to Portal
        </Button>
      </form>
      <p className="text-center type-body-sm text-on-surface-variant">
        New to VicSmart? <TextLink href="/signup">Create a free account</TextLink>
      </p>
    </div>
  );
}
