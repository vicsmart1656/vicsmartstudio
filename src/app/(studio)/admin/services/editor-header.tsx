import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/cn";

const statusStyle = {
  ACTIVE: ["Live", "bg-success-container text-on-success-container"],
  DRAFT: ["Draft", "bg-surface-container-high text-on-surface-variant"],
  PAUSED: ["Paused", "bg-warning-container text-on-warning-container"],
  ARCHIVED: ["Archived", "bg-surface-container-high text-on-surface-variant"],
} as const;

export function EditorHeader({
  title,
  status,
  meta,
}: {
  title: string;
  status: keyof typeof statusStyle;
  meta?: string;
}) {
  const [label, style] = statusStyle[status];
  return (
    <header className="flex flex-col gap-2">
      <Link
        href="/admin/services"
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All services
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="type-headline-md text-balance text-on-surface">{title}</h1>
        <span className={cn("rounded-full px-2.5 py-0.5 type-label-md", style)}>{label}</span>
      </div>
      {meta && <p className="type-body-sm text-on-surface-variant">{meta}</p>}
    </header>
  );
}
