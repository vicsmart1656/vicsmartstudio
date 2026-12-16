import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LogOut, UserRound } from "lucide-react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { getSession } from "@/lib/session";
import { LogoutActions } from "./logout-actions";

export const metadata: Metadata = { title: "Log Out" };

export default function LogoutPage() {
  return (
    <AuthShell showLogo footerNote="VicSmart Client Portal · Secure Session">
      <Suspense
        fallback={
          <div className="h-96 rounded-md border border-outline-variant bg-surface-container-lowest" />
        }
      >
        <LogoutCard />
      </Suspense>
    </AuthShell>
  );
}

async function LogoutCard() {
  const session = await getSession();
  if (!session) redirect("/login");
  const { user } = session;
  const home = user.role === "ADMIN" ? "/admin/dashboard" : "/portal/dashboard";

  return (
    <AuthCard
      centered
      icon={<LogOut />}
      iconTone="error"
      title="Are you sure you want to log out?"
      description={`You're currently signed in as ${user.name}. Your active orders, deliverables, and messages will stay saved for when you return.`}
    >
      <div className="flex items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-container-high text-on-surface-variant"
        >
          <UserRound className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate type-title-md text-on-surface">{user.name}</p>
          <p className="truncate type-body-sm text-on-surface-variant">{user.email}</p>
        </div>
      </div>
      <LogoutActions home={home} />
    </AuthCard>
  );
}
