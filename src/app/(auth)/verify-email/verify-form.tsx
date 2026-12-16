"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FormAlert, OtpInput, TextLink, otpDigits } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

const RESEND_COOLDOWN = 60;

export function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const nextParam = params.get("next");
  const next =
    nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/portal/dashboard";

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function verify(otp: string) {
    if (otp.length !== 6 || loading) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    const { error } = await authClient.emailOtp.verifyEmail({ email, otp });
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error, "That code isn't right. Check it and try again."));
      setCode("");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function resend() {
    setError(null);
    setNotice(null);
    setCooldown(RESEND_COOLDOWN);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });
    if (error && error.status === 429) setError(authErrorMessage(error));
    else setNotice("If that address needs verifying, a new code is on its way.");
  }

  if (!email) {
    return (
      <FormAlert tone="info">
        We couldn&apos;t tell which email to verify. <TextLink href="/login">Sign in</TextLink> and
        we&apos;ll send a fresh code.
      </FormAlert>
    );
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        verify(otpDigits(code));
      }}
      className="flex flex-col gap-5"
    >
      {error && <FormAlert>{error}</FormAlert>}
      {notice && <FormAlert tone="success">{notice}</FormAlert>}
      <OtpInput
        label="Verification code"
        value={code}
        onChange={setCode}
        onComplete={verify}
        disabled={loading}
        hint="Code expires in 10 minutes. Check spam if it doesn't appear."
      />
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={loading}
        disabled={otpDigits(code).length !== 6}
      >
        Verify &amp; Continue
      </Button>
      <div className="flex flex-col gap-2 border-t border-outline-variant pt-4 type-body-sm text-on-surface-variant">
        <div className="flex items-center justify-between gap-2">
          <span>Didn&apos;t receive a code?</span>
          <button
            type="button"
            onClick={resend}
            disabled={cooldown > 0}
            className="rounded-sm type-label-lg text-primary focus-ring hover:underline disabled:cursor-not-allowed disabled:text-on-surface-variant disabled:no-underline"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </div>
        <span>
          Wrong email address? <TextLink href="/signup">Change email</TextLink>
        </span>
      </div>
    </form>
  );
}
