import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create a Free Account" };

export default function SignupPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return (
    <AuthShell>
      <AuthCard
        title="Create a free account"
        description="Set up your free client workspace in seconds. Creating an account doesn't start an order or charge you anything."
      >
        <Suspense>
          <SignupForm googleEnabled={googleEnabled} />
        </Suspense>
      </AuthCard>
    </AuthShell>
  );
}
