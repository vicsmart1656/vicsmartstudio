import type { Metadata } from "next";
import { Suspense } from "react";
import { InterimShell, SignedInCard } from "@/components/layout/interim-shell";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default function AdminDashboardPage() {
  return (
    <InterimShell area="Admin Studio">
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </InterimShell>
  );
}

async function Dashboard() {
  const { user } = await requireAdmin();
  return (
    <SignedInCard
      name={user.name}
      email={user.email}
      lines={[
        "Admin session with two-factor authentication verified.",
        "Studio tools (services, orders, clients, earnings) arrive in later milestones.",
      ]}
    />
  );
}
