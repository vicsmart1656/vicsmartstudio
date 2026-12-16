import type { Metadata } from "next";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Set a New Password" };

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <AuthCard
        icon={<KeyRound />}
        title="Set a new password"
        description="Choose a strong password of at least 8 characters for your VicSmart account. Other devices will be signed out."
      >
        <Suspense>
          <ResetForm />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}
