import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log In" };

export default function LoginPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return (
    <AuthShell>
      <AuthCard
        title="Welcome back"
        description="Sign in to check active orders, chat with your producer, and download deliveries."
      >
        <Suspense>
          <LoginForm googleEnabled={googleEnabled} />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}
