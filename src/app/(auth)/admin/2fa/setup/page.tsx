import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShieldPlus } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { getSession } from "@/lib/session";
import { SetupFlow } from "./setup-flow";

export const metadata: Metadata = { title: "Set Up Two-Factor Authentication" };

export default function TwoFactorSetupPage() {
  return (
    <AuthShell footerNote="Admin Security Setup">
      <AuthCard
        icon={<ShieldPlus />}
        title="Set up two-factor authentication"
        description="Admin Studio requires a second factor. Link an authenticator app once, and you'll enter a 6-digit code each time you sign in."
      >
        <Suspense>
          <Gate />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}

async function Gate() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.user.role !== "ADMIN") redirect("/portal/dashboard");
  if (session.user.twoFactorEnabled) redirect("/admin/dashboard");
  return <SetupFlow email={session.user.email} />;
}
