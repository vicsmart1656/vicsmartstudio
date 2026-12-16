import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageSquareQuote } from "lucide-react";
import {
  ServiceBrowser,
  ServiceGrid,
  type BrowserGig,
} from "@/components/services/service-browser";
import { ButtonLink } from "@/components/ui/button";
import { categoryLabels, deliveryLabel, getPublicServices } from "@/lib/services";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Fixed-scope YouTube production services by VicSmart: video editing, thumbnails, scripts, SEO and full channel management.",
};

export default async function ServicesPage() {
  const services = await getPublicServices();

  const gigs: BrowserGig[] = services.map((s) => ({
    slug: s.slug,
    title: s.title,
    tagline: s.tagline,
    category: s.category,
    categoryLabel: categoryLabels[s.category],
    icon: s.icon,
    coverImageUrl: s.coverImageUrl,
    coverImageAlt: s.coverImageAlt,
    fromCents: s.from.priceCents,
    currency: s.from.currency,
    delivery: deliveryLabel(s.packages[0]),
    monthly: s.billing === "MONTHLY",
    keywords: [
      s.title,
      s.tagline,
      s.summary,
      categoryLabels[s.category],
      s.subcategory ?? "",
      ...s.tags,
    ]
      .join(" ")
      .toLowerCase(),
  }));

  const categories = (Object.keys(categoryLabels) as (keyof typeof categoryLabels)[])
    .filter((c) => services.some((s) => s.category === c))
    .map((c) => ({ value: c, label: categoryLabels[c] }));

  return (
    <div className="bg-surface py-10 lg:py-14">
      <div className="page-container flex flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="type-headline-md text-on-surface">YouTube Production Services</h1>
            <p className="max-w-2xl type-body-md text-on-surface-variant">
              Browse fixed-scope services produced by Victor, or request a custom channel bundle.
            </p>
          </div>
          <ButtonLink
            href="/signup?next=/portal/dashboard"
            variant="secondary"
            leadingIcon={<MessageSquareQuote aria-hidden className="size-4.5" />}
          >
            Request Custom Offer
          </ButtonLink>
        </header>

        {gigs.length === 0 ? (
          <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center type-body-md text-on-surface-variant">
            New services are being prepared. Check back soon.
          </p>
        ) : (
          // Search params are request data: the unfiltered grid is the static fallback.
          <Suspense fallback={<ServiceGrid gigs={gigs} />}>
            <ServiceBrowser gigs={gigs} categories={categories} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
