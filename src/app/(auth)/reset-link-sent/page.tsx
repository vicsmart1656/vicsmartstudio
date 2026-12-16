import type { Metadata } from "next";
import { Suspense } from "react";
import { MailCheck } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { EmailFromQuery } from "@/components/auth/email-from-query";
import { ResetSentActions } from "./reset-sent-actions";

export const metadata: Metadata = { title: "Check Your Email" };

export default function ResetLinkSentPage() {
  return (
    <AuthShell>
      <AuthCard
        icon={<MailCheck />}
        iconTone="success"
        title="Check your email"
        description={
          <p>
            If an account exists for{" "}
            <Suspense fallback={<strong>that address</strong>}>
              <EmailFromQuery fallback="that address" />
            </Suspense>
            , a password reset link is on its way. Open the link to choose a new password.
          </p>
        }
      >
        <Suspense>
          <ResetSentActions />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}
