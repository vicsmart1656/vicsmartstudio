import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronRight, House } from "lucide-react";
import { PackagePanel, type PanelPackage } from "@/components/services/package-panel";
import { ServiceIcon } from "@/components/services/service-icon";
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
  if (!service) return { title: "Service not found" };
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
              <p className="type-label-md text-primary">{categoryLabels[service.category]}</p>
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

            <div className="relative aspect-video overflow-hidden rounded-md border border-outline-variant bg-deep-navy">
              {service.coverImageUrl ? (
                <Image
                  src={service.coverImageUrl}
                  alt={service.coverImageAlt}
                  fill
                  priority
                  sizes="(min-width: 1280px) 800px, (min-width: 1024px) 66vw, 100vw"
                  className="object-cover"
                />
              ) : (
                <div
                  aria-hidden
                  className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--color-dark-surface-container-high),var(--color-deep-navy)_70%)] text-dark-primary"
                >
                  <span className="grid size-20 place-items-center rounded-lg border border-dark-outline-variant bg-dark-surface-container">
                    <ServiceIcon name={service.icon} className="size-9" strokeWidth={1.5} />
                  </span>
                </div>
              )}
            </div>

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
