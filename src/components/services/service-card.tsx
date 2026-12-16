import Image from "next/image";
import Link from "next/link";
import type { ServiceSummary } from "@/content/site";
import { ServiceIcon } from "./service-icon";

/**
 * Service card ("card-action" in the design): 16:9 cover, title, one-line tagline.
 * The whole card is clickable via a stretched link on the title (one tab stop per card).
 * Until real artwork exists (`coverImage`), the cover is a styled placeholder.
 */
export function ServiceCard({
  service,
  headingLevel = 3,
}: {
  service: ServiceSummary;
  headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest transition-[border-color,box-shadow] duration-(--duration-state) ease-out focus-within:border-primary hover:border-outline hover:shadow-sm">
      <div className="relative aspect-video overflow-hidden bg-surface-container-low">
        {service.coverImage ? (
          <Image
            src={service.coverImage}
            alt={service.coverAlt}
            fill
            sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-(--duration-enter) ease-(--ease-standard) group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--color-surface-container-high),var(--color-surface-container-low)_70%)] text-primary"
          >
            <span className="grid size-12 place-items-center rounded-md border border-outline-variant bg-surface-container-lowest">
              <ServiceIcon name={service.icon} className="size-5.5" strokeWidth={1.75} />
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <Heading className="type-title-md font-display text-on-surface">
          <Link
            href={`/services/${service.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary"
          >
            {service.title}
          </Link>
        </Heading>
        <p className="type-body-sm text-on-surface-variant">{service.tagline}</p>
      </div>
    </article>
  );
}
