import { File, FileImage, FileText, FileVideo, Music, X } from "lucide-react";
import { cn } from "@/lib/cn";

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[u]}`;
}

export function FileIcon({ type, className }: { type: string; className?: string }) {
  const Icon = type.startsWith("image/")
    ? FileImage
    : type.startsWith("video/")
      ? FileVideo
      : type.startsWith("audio/")
        ? Music
        : type === "application/pdf" || type.startsWith("text/")
          ? FileText
          : File;
  return <Icon aria-hidden className={className} />;
}

/** A stored file the viewer can download. */
export function FileLink({
  file,
  tone = "default",
}: {
  file: { id: string; name: string; sizeBytes: number; contentType: string };
  tone?: "default" | "inverse";
}) {
  return (
    <a
      href={`/api/files/${file.id}`}
      download
      className={cn(
        "flex max-w-full items-center gap-2.5 rounded-base border px-3 py-2 focus-ring transition-colors",
        tone === "inverse"
          ? "border-white/30 bg-white/10 text-on-primary hover:bg-white/20"
          : "border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary",
      )}
    >
      <FileIcon type={file.contentType} className="size-5 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate type-label-lg">{file.name}</span>
        <span
          className={cn(
            "type-body-sm",
            tone === "inverse" ? "text-on-primary/80" : "text-on-surface-variant",
          )}
        >
          {formatBytes(file.sizeBytes)} · Download
        </span>
      </span>
    </a>
  );
}

/** An upload in progress (or failed / ready), removable before sending. */
export function UploadChip({
  name,
  size,
  type,
  progress,
  status,
  error,
  onRemove,
}: {
  name: string;
  size: number;
  type: string;
  progress: number;
  status: "uploading" | "ready" | "error";
  error?: string;
  onRemove: () => void;
}) {
  return (
    <li
      className={cn(
        "relative flex min-w-0 items-center gap-2 overflow-hidden rounded-base border bg-surface-container-lowest py-1.5 pr-1 pl-2.5",
        status === "error" ? "border-error" : "border-outline-variant",
      )}
    >
      {status === "uploading" && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-primary-container/40 transition-[width]"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      )}
      <FileIcon type={type} className="relative size-4 shrink-0 text-on-surface-variant" />
      <span className="relative flex min-w-0 flex-col">
        <span className="max-w-48 truncate type-label-md text-on-surface">{name}</span>
        <span
          className={cn(
            "type-body-sm",
            status === "error" ? "text-error" : "text-on-surface-variant",
          )}
        >
          {status === "error"
            ? error
            : status === "uploading"
              ? `Uploading ${Math.round(progress * 100)}%`
              : formatBytes(size)}
        </span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${name}`}
        className="relative grid size-7 shrink-0 place-items-center rounded-sm text-on-surface-variant focus-ring hover:bg-surface-container-low hover:text-on-surface"
      >
        <X aria-hidden className="size-4" />
      </button>
    </li>
  );
}
