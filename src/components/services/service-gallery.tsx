"use client";

import { useState } from "react";
import { Film } from "lucide-react";
import type { ServiceIcon as ServiceIconName } from "@/content/site";
import { cn } from "@/lib/cn";
import { MediaImage } from "./media-image";
import { ServiceIcon } from "./service-icon";

export type GalleryItem = { kind: "IMAGE" | "VIDEO"; url: string; alt: string };

/**
 * Service page gallery: a large 16:9 viewer with a thumbnail strip underneath
 * (cover first). Without any media it shows the styled placeholder.
 */
export function ServiceGallery({ items, icon }: { items: GalleryItem[]; icon: ServiceIconName }) {
  const [active, setActive] = useState(0);
  const current = items[active];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-md border border-outline-variant bg-deep-navy">
        {!current ? (
          <div
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--color-dark-surface-container-high),var(--color-deep-navy)_70%)] text-dark-primary"
          >
            <span className="grid size-20 place-items-center rounded-lg border border-dark-outline-variant bg-dark-surface-container">
              <ServiceIcon name={icon} className="size-9" strokeWidth={1.5} />
            </span>
          </div>
        ) : current.kind === "VIDEO" ? (
          <video
            key={current.url}
            src={current.url}
            controls
            playsInline
            preload="metadata"
            aria-label={current.alt || "Service video"}
            className="absolute inset-0 size-full bg-black object-contain"
          />
        ) : (
          <MediaImage
            key={current.url}
            src={current.url}
            alt={current.alt}
            priority={active === 0}
            sizes="(min-width: 1280px) 800px, (min-width: 1024px) 66vw, 100vw"
          />
        )}
      </div>

      {items.length > 1 && (
        <ul className="grid grid-cols-4 gap-3" aria-label="Gallery">
          {items.map((m, i) => (
            <li key={`${m.url}-${i}`}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show ${m.kind === "VIDEO" ? "video" : "image"} ${i + 1}${m.alt ? `: ${m.alt}` : ""}`}
                aria-pressed={i === active}
                className={cn(
                  "relative block aspect-video w-full overflow-hidden rounded-sm border-2 bg-surface-container-low focus-ring",
                  i === active
                    ? "border-primary"
                    : "border-transparent opacity-80 hover:opacity-100",
                )}
              >
                {m.kind === "VIDEO" ? (
                  <span className="absolute inset-0 grid place-items-center bg-deep-navy text-white">
                    <Film aria-hidden className="size-5" />
                  </span>
                ) : (
                  <MediaImage src={m.url} alt="" sizes="200px" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
