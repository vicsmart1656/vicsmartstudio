import type { Metadata } from "next";
import { Suspense } from "react";
import { MailCheck } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { EmailFromQuery } from "@/components/auth/email-from-query";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Verify Your Email" };

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <AuthCard
        icon={<MailCheck />}
        title="Verify your email"
        description={
          <p>
            Enter the 6-digit verification code sent to{" "}
            <Suspense fallback={<strong>your email</strong>}>
              <EmailFromQuery />
            </Suspense>{" "}
            to activate your client account.
          </p>
        }
      >
        <Suspense>
          <VerifyForm />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}
