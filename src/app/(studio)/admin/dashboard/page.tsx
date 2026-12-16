import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { user } = await requireAdmin();
  const counts = await db.service.groupBy({ by: ["status"], _count: true });
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-md text-on-surface">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="type-body-md text-on-surface-variant">
          Orders, messages and earnings will appear here as those parts of the studio go live.
        </p>
      </header>

      <Link
        href="/admin/services"
        className="group flex max-w-xl items-center gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-5 focus-ring transition-colors hover:border-primary"
      >
        <span className="grid size-11 place-items-center rounded-md bg-primary-container/40 text-primary">
          <LayoutGrid aria-hidden className="size-5" />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="type-title-md text-on-surface">Services</span>
          <span className="type-body-sm text-on-surface-variant">
            {count("ACTIVE")} active · {count("DRAFT")} draft · {count("PAUSED")} paused
          </span>
        </span>
        <ArrowRight
          aria-hidden
          className="size-5 text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
        />
      </Link>
    </div>
  );
}
