import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronDown, ChevronRight, House, MapPin, Minus } from "lucide-react";
import { PackagePanel, type PanelPackage } from "@/components/services/package-panel";
import { ServiceGallery } from "@/components/services/service-gallery";
import { ServiceViewTracker } from "@/components/services/service-tracker";
import { RichText } from "@/components/ui/rich-text";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import {
  categoryLabels,
  deliveryLabel,
  getPublicService,
  getStudioProfile,
  tierLabels,
} from "@/lib/services";

export function ServiceSkeleton() {
  return (
    <div className="bg-surface py-8 lg:py-12" aria-busy="true">
      <div className="page-container grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="h-4 w-48 animate-pulse rounded-sm bg-surface-container" />
          <div className="h-10 w-3/4 animate-pulse rounded-sm bg-surface-container" />
          <div className="aspect-video w-full animate-pulse rounded-md bg-surface-container" />
        </div>
        <div className="h-72 animate-pulse rounded-md bg-surface-container lg:col-span-4" />
      </div>
      <span className="sr-only">Loading service…</span>
    </div>
  );
}

/**
 * A service page: gallery, about, package comparison, FAQs and the package panel.
 * Shown on the public site and, for signed-in clients, inside the portal.
 */
export async function ServiceDetail({
  slug,
  servicesHref = "/services",
  home = { href: "/", label: "Home" },
  embedded = false,
}: {
  slug: string;
  /** The catalogue this page belongs to (breadcrumb). */
  servicesHref?: string;
  /** First breadcrumb: the site home, or the portal dashboard. */
  home?: { href: string; label: string };
  /** Inside the portal shell, which already provides the page container. */
  embedded?: boolean;
}) {
  const service = await getPublicService(slug);
  if (!service) notFound();

  const monthly = service.billing === "MONTHLY";
  const packages: PanelPackage[] = service.packages.map((p) => ({
    tier: p.tier,
    tierLabel: tierLabels[p.tier],
    title: p.title,
    description: p.description,
    price: formatMoney(p.priceCents, p.currency) + (monthly ? "/mo" : ""),
    delivery: deliveryLabel(p),
    revisions: p.revisionLimit === 1 ? "1 revision" : `${p.revisionLimit} revisions`,
    deliverables: p.deliverables,
  }));

  const studio = await getStudioProfile();
  const country = countryName(studio.country);

  return (
    <div className={embedded ? undefined : "bg-surface py-8 lg:py-12"}>
      <ServiceViewTracker slug={service.slug} />
      <div className={embedded ? "flex flex-col gap-6" : "page-container flex flex-col gap-6"}>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 type-body-sm text-on-surface-variant">
            <li>
              <Link
                href={home.href}
                className="flex items-center gap-1 rounded-sm focus-ring hover:text-primary"
              >
                <House aria-hidden className="size-4" />
                <span className="sr-only">{home.label}</span>
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li>
              <Link href={servicesHref} className="rounded-sm focus-ring hover:text-primary">
                Services
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="text-on-surface">
              {service.title}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-8 lg:col-span-8">
            <header className="flex flex-col gap-3">
              <p className="type-label-md text-primary">
                {categoryLabels[service.category]}
                {service.subcategory && ` · ${service.subcategory}`}
              </p>
              <h1 className="type-headline-lg text-balance text-on-surface">{service.title}</h1>
              <div className="flex items-center gap-3">
                {studio.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the studio's uploaded photo
                  <img src={studio.image} alt="" className="size-10 rounded-full object-cover" />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-10 place-items-center rounded-full bg-deep-navy type-label-lg text-white"
                  >
                    {studio.name.trim().charAt(0).toUpperCase() || "V"}
                  </span>
                )}
                <div className="flex flex-col">
                  <span className="type-label-lg text-on-surface">
                    {studio.name} · VicSmart Studio
                  </span>
                  {country && (
                    <span className="inline-flex items-center gap-1 type-body-sm text-on-surface-variant">
                      <MapPin aria-hidden className="size-3.5" />
                      {country}
                    </span>
                  )}
                </div>
              </div>
            </header>

            <ServiceGallery icon={service.icon} items={service.media} title={service.title} />

            {/* On small screens the package panel sits right after the cover. */}
            <div className="lg:hidden">
              <PackagePanel slug={service.slug} packages={packages} />
            </div>

            <section aria-labelledby="about-title" className="flex flex-col gap-3">
              <h2 id="about-title" className="type-headline-sm text-on-surface">
                About this service
              </h2>
              <RichText
                source={service.description}
                className="type-body-md text-pretty text-on-surface-variant"
              />
            </section>

            {service.packages.length > 1 && (
              <section aria-labelledby="compare-title" className="flex flex-col gap-3">
                <h2 id="compare-title" className="type-headline-sm text-on-surface">
                  Compare packages
                </h2>
                <div className="overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest">
                  <table className="w-full min-w-[560px] text-left">
                    <thead className="bg-surface-container-low">
                      <tr>
                        <th
                          scope="col"
                          className="w-2/5 px-4 py-3 type-label-lg text-on-surface-variant"
                        >
                          <span className="sr-only">Feature</span>
                        </th>
                        {packages.map((p) => (
                          <th
                            key={p.tier}
                            scope="col"
                            className="border-l border-outline-variant px-4 py-3 align-top"
                          >
                            <span className="block type-label-md text-on-surface-variant uppercase">
                              {p.tierLabel}
                            </span>
                            <span className="block type-title-md text-on-surface">{p.price}</span>
                            <span className="block type-body-sm text-on-surface-variant">
                              {p.title}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {service.features.map((f) => (
                        <tr key={f.label}>
                          <th
                            scope="row"
                            className="px-4 py-3 type-body-sm font-normal text-on-surface"
                          >
                            {f.label}
                          </th>
                          {service.packages.map((p) => (
                            <td key={p.tier} className="border-l border-outline-variant px-4 py-3">
                              {f.tiers.includes(p.tier) ? (
                                <Check aria-label="Included" className="size-4.5 text-success" />
                              ) : (
                                <Minus
                                  aria-label="Not included"
                                  className="size-4.5 text-outline-variant"
                                />
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr>
                        <th
                          scope="row"
                          className="px-4 py-3 type-body-sm font-normal text-on-surface"
                        >
                          Delivery
                        </th>
                        {packages.map((p) => (
                          <td
                            key={p.tier}
                            className="border-l border-outline-variant px-4 py-3 type-body-sm text-on-surface"
                          >
                            {p.delivery}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-4 py-3 type-body-sm font-normal text-on-surface"
                        >
                          Revisions
                        </th>
                        {packages.map((p) => (
                          <td
                            key={p.tier}
                            className="border-l border-outline-variant px-4 py-3 type-body-sm text-on-surface"
                          >
                            {p.revisions}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {service.faqs.length > 0 && (
              <section aria-labelledby="faq-title" className="flex flex-col gap-3">
                <h2 id="faq-title" className="type-headline-sm text-on-surface">
                  Frequently asked questions
                </h2>
                <div className="divide-y divide-outline-variant overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
                  {service.faqs.map((f, i) => (
                    <details key={f.question} open={i === 0} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 type-title-md text-on-surface focus-ring focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
                        {f.question}
                        <ChevronDown
                          aria-hidden
                          className="size-4.5 shrink-0 transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <p className="px-4 pb-4 type-body-sm text-on-surface-variant">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24">
              <PackagePanel slug={service.slug} packages={packages} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
