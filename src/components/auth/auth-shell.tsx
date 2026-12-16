import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";

/**
 * Focused auth layout (design: no top navigation). Centered card, slim footer.
 * `showLogo` adds the top-left wordmark used on the log-out screen.
 */
export function AuthShell({
  children,
  footerNote = "Solo YouTube Automation Portal",
  showLogo = false,
}: {
  children: ReactNode;
  footerNote?: string;
  showLogo?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {showLogo && (
        <header className="px-6 pt-6 md:px-20">
          <Logo />
        </header>
      )}
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[448px]">{children}</div>
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4">
        <div className="flex flex-col items-center justify-between gap-1 border-t border-outline-variant py-4 type-body-sm text-on-surface-variant sm:flex-row">
          <span>© 2026 VicSmart Studio</span>
          <span>{footerNote}</span>
        </div>
      </footer>
    </div>
  );
}

type Tone = "primary" | "success" | "error";

const toneClasses: Record<Tone, string> = {
  primary: "bg-primary-container text-on-primary-container",
  success: "bg-success-container text-on-success-container",
  error: "bg-error-container text-on-error-container",
};

export function AuthCard({
  icon,
  iconTone = "primary",
  badge,
  title,
  description,
  aside,
  centered = false,
  children,
}: {
  icon?: ReactNode;
  iconTone?: Tone;
  badge?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Element on the right of the icon row (e.g. signed-in email pill). */
  aside?: ReactNode;
  centered?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-md border border-outline-variant bg-surface-container-lowest p-8">
      <div className={cn("flex flex-col gap-2", centered && "items-center text-center")}>
        {(icon || aside) && (
          <div className="mb-2 flex w-full items-center justify-between gap-2">
            {icon && (
              <span
                aria-hidden
                className={cn(
                  "grid size-11 place-items-center [&_svg]:size-5",
                  centered ? "mx-auto size-14 rounded-full" : "rounded-base",
                  toneClasses[iconTone],
                )}
              >
                {icon}
              </span>
            )}
            {aside}
          </div>
        )}
        {badge}
        <h1 className="type-headline-md text-on-surface">{title}</h1>
        {description && <div className="type-body-md text-on-surface-variant">{description}</div>}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-1" role="separator">
      <span className="h-px flex-1 bg-outline-variant" />
      <span className="type-label-md text-on-surface-variant">{children}</span>
      <span className="h-px flex-1 bg-outline-variant" />
    </div>
  );
}

export function AuthFooterLinks({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 flex flex-col items-center gap-2 border-t border-outline-variant pt-4 text-center type-body-sm text-on-surface-variant">
      {children}
    </div>
  );
}
