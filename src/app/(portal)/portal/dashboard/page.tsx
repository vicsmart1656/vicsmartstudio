import type { Metadata } from "next";
import { Suspense } from "react";
import { InterimShell, SignedInCard } from "@/components/layout/interim-shell";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default function ClientDashboardPage() {
  return (
    <InterimShell area="Client Portal">
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </InterimShell>
  );
}

async function Dashboard() {
  const { user } = await requireClient("/portal/dashboard");
  return (
    <SignedInCard
      name={user.name}
      email={user.email}
      lines={[
        "Your account is verified and active.",
        "Orders, messages and deliveries arrive here in the next milestones.",
      ]}
    />
  );
}
