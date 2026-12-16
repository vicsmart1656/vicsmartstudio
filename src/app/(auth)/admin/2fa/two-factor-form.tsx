"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormAlert, OtpInput, TextLink, otpDigits } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { cn } from "@/lib/cn";

type Method = "totp" | "backup";

export function TwoFactorForm() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("totp");
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState("");
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function verify(value: string) {
    if (loading) return;
    setError(null);
    setLoading(true);
    const { error } =
      method === "totp"
        ? await authClient.twoFactor.verifyTotp({ code: value, trustDevice: trust })
        : await authClient.twoFactor.verifyBackupCode({ code: value.trim(), trustDevice: trust });
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error));
      setCode("");
      return;
    }
    router.replace("/admin/dashboard");
    router.refresh();
  }

  const tabs: { id: Method; label: string }[] = [
    { id: "totp", label: "Authenticator App" },
    { id: "backup", label: "Backup Code" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Verification method"
        className="grid grid-cols-2 gap-1 rounded-base bg-surface-container-low p-1"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={method === t.id}
            aria-controls="two-factor-panel"
            onClick={() => {
              setMethod(t.id);
              setError(null);
            }}
            className={cn(
              "rounded-[6px] px-3 py-2 type-label-lg focus-ring transition-colors",
              method === t.id
                ? "bg-surface-container-lowest text-on-surface shadow-sm"
                : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form
        id="two-factor-panel"
        role="tabpanel"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          verify(method === "totp" ? otpDigits(code) : backup);
        }}
        className="flex flex-col gap-5"
      >
        {error && (
          <FormAlert>
            {error}
            {error.includes("expired") && (
              <>
                {" "}
                <TextLink href="/admin/login">Sign in again</TextLink>
              </>
            )}
          </FormAlert>
        )}

        {method === "totp" ? (
          <OtpInput
            label="6-digit authenticator code"
            value={code}
            onChange={setCode}
            onComplete={verify}
            disabled={loading}
            hint="Open your authenticator app (Google Authenticator, 1Password, Authy…) and enter the code for VicSmart Admin."
          />
        ) : (
          <TextField
            label="Backup code"
            autoComplete="one-time-code"
            spellCheck={false}
            placeholder="xxxxx-xxxxx"
            value={backup}
            onChange={(e) => setBackup(e.target.value)}
            hint="Each backup code works once. Use one if you can't reach your authenticator."
            autoFocus
          />
        )}

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          disabled={method === "totp" ? otpDigits(code).length !== 6 : backup.trim().length < 6}
        >
          Verify &amp; Open Admin Dashboard
        </Button>

        <div className="border-t border-outline-variant pt-4">
          <Checkbox
            label="Trust this browser for 30 days"
            description="Only on a private device you control. You can revoke trusted browsers in Settings."
            checked={trust}
            onChange={(e) => setTrust(e.target.checked)}
          />
        </div>
      </form>
    </div>
  );
}
