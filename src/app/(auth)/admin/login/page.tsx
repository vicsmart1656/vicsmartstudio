import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { AdminLoginForm } from "./admin-login-form";

export const metadata: Metadata = { title: "Admin Studio Sign In" };

export default function AdminLoginPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return (
    <AuthShell footerNote="Admin Control Center">
      <AuthCard
        badge={
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-primary-container px-2.5 py-1 type-label-md text-on-primary-container">
            <ShieldCheck aria-hidden className="size-3.5" /> Admin Studio Access
          </span>
        }
        title="Sign in to Admin Studio"
        description="Manage services, active client orders, and studio payouts. Two-factor authentication is required."
      >
        <AdminLoginForm googleEnabled={googleEnabled} />
      </AuthCard>
    </AuthShell>
  );
}
