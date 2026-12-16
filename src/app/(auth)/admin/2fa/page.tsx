import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { TwoFactorForm } from "./two-factor-form";

export const metadata: Metadata = { title: "Two-Factor Verification" };

export default function AdminTwoFactorPage() {
  return (
    <AuthShell footerNote="Admin Security Verification">
      <AuthCard
        icon={<Shield />}
        title="Two-Factor Verification"
        description="Choose a verification method to unlock your VicSmart Admin Studio session."
      >
        <TwoFactorForm />
      </AuthCard>
    </AuthShell>
  );
}
