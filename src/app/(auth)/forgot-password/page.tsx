"use client";

import { ArrowLeft, Mail, RotateCcwKey } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, AuthFooterLinks, AuthShell } from "@/components/auth/auth-shell";
import { FormAlert, TextLink } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    const { error } = await authClient.requestPasswordReset({
      email: value,
      redirectTo: "/reset-password",
    });
    setLoading(false);
    if (error?.status === 429) {
      setError("Too many requests. Wait a few minutes, then try again.");
      return;
    }
    // Same response whether or not the account exists (PRD §6.4).
    router.push(`/reset-link-sent?email=${encodeURIComponent(value)}`);
  }

  return (
    <AuthShell>
      <AuthCard
        icon={<RotateCcwKey />}
        title="Reset your password"
        description="Enter the email linked to your VicSmart account and I'll send you a password reset link."
      >
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {error && <FormAlert>{error}</FormAlert>}
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@channel.com"
            leadingIcon={<Mail />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>
            Send Reset Link
          </Button>
        </form>
        <AuthFooterLinks>
          <TextLink href="/login" className="inline-flex items-center gap-1.5">
            <ArrowLeft aria-hidden className="size-4" /> Back to Sign In
          </TextLink>
        </AuthFooterLinks>
      </AuthCard>
    </AuthShell>
  );
}
