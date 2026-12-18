import Link from "next/link";
import { Clock, Repeat } from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { ServiceIcon as ServiceIconName } from "@/content/site";
import { MediaImage } from "./media-image";
import { ServiceIcon } from "./service-icon";

/** Plain, serialisable card data (shared by the server grid and the client browser). */
export type GigCardData = {
  slug: string;
  title: string;
  categoryLabel: string;
  icon: ServiceIconName;
  cover: { url: string; alt: string } | null;
  /** The studio owner's name and photo (from Account settings). */
  studio: { name: string; image: string | null };
  fromCents: number;
  currency: string;
  delivery: string;
  monthly: boolean;
  /** Where the card opens; defaults to the public service page. */
  href?: string;
};

/**
 * Marketplace card ("gig" in the design): 16:9 cover, producer row, title,
 * delivery + starting price footer. The title link is stretched over the card.
 * No ratings or "Top Rated" badges until real reviews exist (PRD: no fabricated proof).
 */
export function GigCard({ gig, priority = false }: { gig: GigCardData; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest transition-[border-color,box-shadow] duration-(--duration-state) ease-out focus-within:border-primary hover:border-outline hover:shadow-md">
      <div className="relative aspect-video overflow-hidden bg-surface-container-low">
        {gig.cover ? (
          <MediaImage
            src={gig.cover.url}
            alt={gig.cover.alt}
            priority={priority}
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="transition-transform duration-(--duration-enter) ease-(--ease-standard) group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--color-surface-container-high),var(--color-surface-container-low)_70%)] text-primary"
          >
            <span className="grid size-12 place-items-center rounded-md border border-outline-variant bg-surface-container-lowest">
              <ServiceIcon name={gig.icon} className="size-5.5" strokeWidth={1.75} />
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-deep-navy/85 px-2.5 py-0.5 type-label-md text-white backdrop-blur-sm">
          {gig.categoryLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="flex items-center gap-2 type-label-md text-on-surface-variant">
          {gig.studio.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- the studio's uploaded photo
            <img src={gig.studio.image} alt="" className="size-6 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-full bg-deep-navy text-[11px] font-semibold text-white"
            >
              {gig.studio.name.trim().charAt(0).toUpperCase() || "V"}
            </span>
          )}
          {gig.studio.name} · VicSmart Studio
        </p>
        <h3 className="type-title-md font-display text-on-surface group-hover:text-primary">
          <Link
            href={gig.href ?? `/services/${gig.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary"
          >
            {gig.title}
          </Link>
        </h3>
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-outline-variant px-4 py-3">
        <span className="flex items-center gap-1.5 type-body-sm text-on-surface-variant">
          {gig.monthly ? (
            <Repeat aria-hidden className="size-4" />
          ) : (
            <Clock aria-hidden className="size-4" />
          )}
          {gig.delivery}
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-[11px] font-semibold tracking-wide text-on-surface-variant uppercase">
            From
          </span>
          <span className="type-mono-md font-semibold text-on-surface tabular-nums">
            {formatMoney(gig.fromCents, gig.currency)}
            {gig.monthly && <span className="type-body-sm font-normal">/mo</span>}
          </span>
        </span>
      </footer>
    </article>
  );
}
