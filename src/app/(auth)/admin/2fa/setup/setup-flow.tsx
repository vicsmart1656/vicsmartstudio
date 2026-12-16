"use client";

import { Check, Copy, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { FormAlert, OtpInput, PasswordField, otpDigits } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

type Enrollment = { totpURI: string; backupCodes: string[] };

export function SetupFlow({ email }: { email: string }) {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  return enrollment ? (
    <ScanAndVerify enrollment={enrollment} />
  ) : (
    <ConfirmPassword email={email} onEnrolled={setEnrollment} />
  );
}

/* Step 1: re-authenticate before creating a secret (PRD §6.5: removal/enrolment needs re-auth). */
function ConfirmPassword({
  email,
  onEnrolled,
}: {
  email: string;
  onEnrolled: (e: Enrollment) => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { data, error } = await authClient.twoFactor.enable({
      password,
      issuer: "VicSmart Admin",
    });
    setLoading(false);
    if (error || !data || !("totpURI" in data)) {
      setError(authErrorMessage(error, "Incorrect password."));
      return;
    }
    onEnrolled({ totpURI: data.totpURI, backupCodes: data.backupCodes });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="type-body-sm text-on-surface-variant">
        Step 1 of 2 · Confirm it&apos;s you, <strong className="text-on-surface">{email}</strong>.
      </p>
      {error && <FormAlert>{error}</FormAlert>}
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        autoFocus
      />
      <Button type="submit" size="lg" fullWidth loading={loading} disabled={!password}>
        Continue
      </Button>
    </form>
  );
}

/* Step 2: scan, save backup codes, confirm with a live code. */
function ScanAndVerify({ enrollment }: { enrollment: Enrollment }) {
  const router = useRouter();
  const [qrSvg, setQrSvg] = useState<string>("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const secret = new URL(enrollment.totpURI).searchParams.get("secret") ?? "";
  const codesText = enrollment.backupCodes.join("\n");

  useEffect(() => {
    QRCode.toString(enrollment.totpURI, { type: "svg", margin: 1, width: 184 }).then(setQrSvg);
  }, [enrollment.totpURI]);

  async function verify(value: string) {
    if (loading || !saved) return;
    setError(null);
    setLoading(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code: value });
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error));
      setCode("");
      return;
    }
    router.replace("/admin/dashboard");
    router.refresh();
  }

  function download() {
    const blob = new Blob(
      [
        `VicSmart Admin backup codes\nEach code works once. Store somewhere safe.\n\n${codesText}\n`,
      ],
      { type: "text/plain" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vicsmart-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="type-body-sm text-on-surface-variant">
        Step 2 of 2 · Link your authenticator app.
      </p>

      <div className="flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4 sm:flex-row sm:items-start">
        <div
          role="img"
          aria-label="QR code to add VicSmart Admin to your authenticator app"
          className="size-[184px] shrink-0 overflow-hidden rounded-base bg-white"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <div className="flex min-w-0 flex-col gap-2 type-body-sm text-on-surface-variant">
          <p>Scan the code with your authenticator app, or enter this key manually:</p>
          <code className="rounded-base bg-surface-container-lowest px-2 py-1.5 type-mono-sm break-all text-on-surface">
            {secret}
          </code>
        </div>
      </div>

      <section aria-labelledby="backup-title" className="flex flex-col gap-3">
        <h2 id="backup-title" className="type-title-md text-on-surface">
          Save your backup codes
        </h2>
        <p className="type-body-sm text-on-surface-variant">
          If you lose your phone, each of these codes signs you in once. They won&apos;t be shown
          again.
        </p>
        <ul className="grid grid-cols-2 gap-1.5 rounded-md border border-outline-variant bg-surface-container-low p-3">
          {enrollment.backupCodes.map((c) => (
            <li key={c} className="type-mono-sm text-on-surface">
              {c}
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={
              copied ? (
                <Check aria-hidden className="size-3.5" />
              ) : (
                <Copy aria-hidden className="size-3.5" />
              )
            }
            onClick={async () => {
              await navigator.clipboard.writeText(codesText);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Download aria-hidden className="size-3.5" />}
            onClick={download}
          >
            Download
          </Button>
        </div>
        <Checkbox
          label="I've saved my backup codes somewhere safe"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
      </section>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          verify(otpDigits(code));
        }}
        className="flex flex-col gap-4 border-t border-outline-variant pt-5"
      >
        {error && <FormAlert>{error}</FormAlert>}
        <OtpInput
          label="Enter the 6-digit code from your app"
          value={code}
          onChange={setCode}
          onComplete={verify}
          disabled={loading || !saved}
          autoFocus={false}
          hint={saved ? undefined : "Confirm you've saved your backup codes first."}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          disabled={!saved || otpDigits(code).length !== 6}
        >
          Turn On 2FA &amp; Open Dashboard
        </Button>
      </form>
    </div>
  );
}
