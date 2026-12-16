"use client";

import { ArrowLeft, Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthFooterLinks } from "@/components/auth/auth-shell";
import { FormAlert, TextLink } from "@/components/auth/fields";
import { Button, buttonClasses } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const COOLDOWN = 60;

export function ResetSentActions() {
  const email = useSearchParams().get("email") ?? "";
  const [cooldown, setCooldown] = useState(COOLDOWN);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function resend() {
    setCooldown(COOLDOWN);
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    setMessage(
      error?.status === 429
        ? { tone: "error", text: "Too many requests. Wait a few minutes, then try again." }
        : { tone: "success", text: "If the account exists, a new link is on its way." },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      <a href="mailto:" className={buttonClasses({ size: "lg", fullWidth: true })}>
        <Mail aria-hidden className="size-4" /> Open Email App
      </a>
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={resend}
        disabled={!email || cooldown > 0}
        className="border-outline-variant"
      >
        {cooldown > 0 ? `Resend Reset Link (${cooldown}s)` : "Resend Reset Link"}
      </Button>
      <AuthFooterLinks>
        <span>
          Wrong email address? <TextLink href="/forgot-password">Try another email</TextLink>
        </span>
        <TextLink href="/login" className="inline-flex items-center gap-1.5">
          <ArrowLeft aria-hidden className="size-4" /> Back to Sign In
        </TextLink>
      </AuthFooterLinks>
    </div>
  );
}
