import type { Metadata } from "next";
import { ExternalLink, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StudioNav } from "@/components/layout/studio-nav";
import { ButtonLink } from "@/components/ui/button";

/** Private admin area: never indexed (PRD §13.6). */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Admin studio shell. Static chrome only: every page re-checks `requireAdmin()`
 * itself (inside Suspense), which is the real authorization boundary.
 */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-base focus:bg-primary focus:px-3 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur">
        <div className="page-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo href="/admin/dashboard" />
            <span className="hidden rounded-full bg-surface-container-low px-2.5 py-1 type-label-md text-on-surface-variant sm:inline">
              Studio
            </span>
          </div>
          <div className="flex items-center gap-2">
            <StudioNav />
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-outline-variant md:block" />
            <ButtonLink
              href="/"
              variant="ghost"
              className="hidden md:inline-flex"
              leadingIcon={<ExternalLink aria-hidden className="size-4" />}
            >
              View site
            </ButtonLink>
            <ButtonLink
              href="/logout"
              variant="ghost"
              leadingIcon={<LogOut aria-hidden className="size-4" />}
            >
              <span className="hidden sm:inline">Log Out</span>
              <span className="sr-only sm:hidden">Log Out</span>
            </ButtonLink>
          </div>
        </div>
      </header>
      <main id="main" className="page-container flex-1 py-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
