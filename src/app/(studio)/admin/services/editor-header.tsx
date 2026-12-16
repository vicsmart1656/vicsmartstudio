import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function EditorHeader({ title, meta }: { title: string; meta?: string }) {
  return (
    <header className="flex flex-col gap-2">
      <Link
        href="/admin/services"
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All services
      </Link>
      <h1 className="type-headline-md text-balance text-on-surface">{title}</h1>
      {meta && <p className="type-body-sm text-on-surface-variant">{meta}</p>}
    </header>
  );
}
