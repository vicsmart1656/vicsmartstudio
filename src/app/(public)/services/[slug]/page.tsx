import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronDown, ChevronRight, House, Minus } from "lucide-react";
import { PackagePanel, type PanelPackage } from "@/components/services/package-panel";
import { ServiceGallery } from "@/components/services/service-gallery";
import { formatMoney } from "@/lib/format";
import {
  categoryLabels,
  deliveryLabel,
  getPublicService,
  getPublicServices,
  tierLabels,
} from "@/lib/services";

export async function generateStaticParams() {
  const services = await getPublicServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublicService(slug);
  // Runs before streaming starts, so a missing/unpublished service gets a real 404 status.
  if (!service) notFound();
  return {
    title: service.seoTitle ?? service.title,
    description: service.seoDescription ?? service.summary,
  };
}

export default function ServicePage({ params }: PageProps<"/services/[slug]">) {
  // Services created after the build render on first request: stream behind a skeleton.
  return (
    <Suspense fallback={<ServiceSkeleton />}>
      <ServiceContent params={params} />
    </Suspense>
  );
}

function ServiceSkeleton() {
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

async function ServiceContent({ params }: Pick<PageProps<"/services/[slug]">, "params">) {
  const { slug } = await params;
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

  const about = [service.summary, ...service.description.split(/\n{2,}/)]
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-surface py-8 lg:py-12">
      <div className="page-container flex flex-col gap-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 type-body-sm text-on-surface-variant">
            <li>
              <Link
                href="/"
                className="flex items-center gap-1 rounded-sm focus-ring hover:text-primary"
              >
                <House aria-hidden className="size-4" />
                <span className="sr-only">Home</span>
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li>
              <Link href="/services" className="rounded-sm focus-ring hover:text-primary">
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
              <p className="type-body-lg text-on-surface-variant">{service.tagline}</p>
              <p className="flex items-center gap-2 type-label-lg text-on-surface">
                <span
                  aria-hidden
                  className="grid size-8 place-items-center rounded-full bg-deep-navy text-[13px] font-semibold text-white"
                >
                  V
                </span>
                Produced by Victor · VicSmart Studio
              </p>
            </header>

            <ServiceGallery
              icon={service.icon}
              items={[
                ...(service.coverImageUrl
                  ? [
                      {
                        kind: "IMAGE" as const,
                        url: service.coverImageUrl,
                        alt: service.coverImageAlt,
                      },
                    ]
                  : []),
                ...service.media,
              ]}
            />

            {/* On small screens the package panel sits right after the cover. */}
            <div className="lg:hidden">
              <PackagePanel packages={packages} orderingOpen={false} />
            </div>

            <section aria-labelledby="about-title" className="flex flex-col gap-3">
              <h2 id="about-title" className="type-headline-sm text-on-surface">
                About this service
              </h2>
              {about.map((p, i) => (
                <p key={i} className="type-body-md text-pretty text-on-surface-variant">
                  {p}
                </p>
              ))}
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
              <PackagePanel packages={packages} orderingOpen={false} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
