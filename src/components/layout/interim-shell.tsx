import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

/**
 * Temporary signed-in shell used until the full portal (M4) and admin (M7) layouts
 * are built from the dashboard designs. Proves auth guards end to end.
 */
export function InterimShell({ area, children }: { area: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="page-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded-full bg-surface-container-low px-2.5 py-1 type-label-md text-on-surface-variant">
              {area}
            </span>
          </div>
          <ButtonLink
            href="/logout"
            variant="ghost"
            leadingIcon={<LogOut aria-hidden className="size-4" />}
          >
            Log Out
          </ButtonLink>
        </div>
      </header>
      <main id="main" className="page-container flex-1 py-12">
        {children}
      </main>
    </div>
  );
}

export function SignedInCard({
  name,
  email,
  lines,
}: {
  name: string;
  email: string;
  lines: string[];
}) {
  return (
    <div className="max-w-xl rounded-md border border-outline-variant bg-surface-container-lowest p-6">
      <h1 className="type-headline-md text-on-surface">Welcome, {name.split(" ")[0]}</h1>
      <p className="mt-1 type-body-md text-on-surface-variant">
        Signed in as <span className="type-mono-sm text-on-surface">{email}</span>
      </p>
      <ul className="mt-4 list-disc space-y-1 pl-5 type-body-sm text-on-surface-variant">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
