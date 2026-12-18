import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A titled card on the profile and settings pages. */
export function SettingsSection({
  id,
  title,
  description,
  badge,
  tone = "default",
  className,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  tone?: "default" | "danger";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(
        "flex flex-col gap-5 rounded-md border bg-surface-container-lowest p-6 lg:p-8",
        tone === "danger" ? "border-error/40" : "border-outline-variant",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="type-title-lg text-on-surface">
            {title}
          </h2>
          {description && <p className="type-body-md text-on-surface-variant">{description}</p>}
        </div>
        {badge}
      </header>
      {children}
    </section>
  );
}

/** Small pill used next to section titles ("2FA on", "Google"…). */
export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 type-label-md",
        tone === "success"
          ? "bg-success-container text-on-success-container"
          : "bg-surface-container-low text-on-surface-variant",
      )}
    >
      {children}
    </span>
  );
}
