import Link from "next/link";
import { cn } from "@/lib/cn";

function PlayMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

/** VicSmart wordmark: navy play tile + Manrope wordmark (per design). */
export function Logo({
  size = "md",
  href = "/",
  className,
}: {
  size?: "sm" | "md";
  href?: string | null;
  className?: string;
}) {
  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "grid place-items-center rounded-base bg-deep-navy text-white",
          size === "md" ? "size-9" : "size-8",
        )}
      >
        <PlayMark className={size === "md" ? "size-5" : "size-4.5"} />
      </span>
      <span className="type-title-lg tracking-tight text-on-surface">VicSmart</span>
    </>
  );

  if (!href)
    return <span className={cn("inline-flex items-center gap-2", className)}>{content}</span>;

  return (
    <Link
      href={href}
      aria-label="VicSmart home"
      className={cn("inline-flex items-center gap-2 rounded-base focus-ring", className)}
    >
      {content}
    </Link>
  );
}
