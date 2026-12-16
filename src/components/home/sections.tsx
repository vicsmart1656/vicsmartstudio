import Image from "next/image";
import { ChevronDown, CircleCheck, Star, UserRound, Video } from "lucide-react";
import { ServiceCard } from "@/components/services/service-card";
import { ButtonLink } from "@/components/ui/button";
import {
  brandSlides,
  finalCta,
  homeFaqs,
  howItWorks,
  services,
  studio,
  testimonials,
  visible,
} from "@/content/site";
import { BrandSlider } from "./brand-slider";

function SectionTitle({ id, title, body }: { id: string; title: string; body?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h2 id={id} className="type-headline-lg text-balance text-on-surface">
        {title}
      </h2>
      {body && <p className="type-body-md text-on-surface-variant">{body}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------- Services */

export function FeaturedServices() {
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className="scroll-mt-16 bg-surface py-12 lg:py-section"
    >
      <div className="page-container flex flex-col gap-8">
        <SectionTitle
          id="services-title"
          title="YouTube Automation Services"
          body="Pick a single deliverable or bundle your channel workflow."
        />
        <ul className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <li key={s.slug}>
              <ServiceCard service={s} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------- Studio + How it works */

export function StudioAndHowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="studio-title"
      className="scroll-mt-16 border-y border-outline-variant bg-surface-container-low py-12 lg:py-section"
    >
      <div className="page-container flex flex-col gap-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <h2 id="studio-title" className="type-headline-lg text-balance text-on-surface">
              {studio.title}
            </h2>
            <p className="type-body-md text-on-surface-variant">{studio.body}</p>
            <ul className="flex flex-col gap-2 pt-1">
              {studio.points.map((p) => (
                <li key={p} className="flex items-center gap-2 type-body-md text-on-surface">
                  <CircleCheck aria-hidden className="size-4.5 shrink-0 text-primary" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <figure className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-sm">
              <div className="relative aspect-video overflow-hidden bg-surface-container">
                {studio.photo ? (
                  <Image
                    src={studio.photo}
                    alt={studio.photoAlt}
                    fill
                    sizes="(min-width: 1024px) 700px, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div
                    aria-hidden
                    className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_70%_30%,var(--color-surface-container-high),var(--color-surface-container-low)_70%)]"
                  >
                    <span className="grid size-16 place-items-center rounded-lg border border-outline-variant bg-surface-container-lowest text-primary">
                      <Video className="size-7" strokeWidth={1.5} />
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="flex items-center justify-between gap-4 border-t border-outline-variant px-6 py-4">
                <div className="flex items-center gap-2">
                  <Avatar src={studio.producerAvatar} name={studio.producerName} size="size-9" />
                  <div>
                    <span className="block font-display text-[16px] leading-[22px] font-semibold text-on-surface">
                      {studio.producerName}
                    </span>
                    <span className="block type-body-sm text-on-surface-variant">
                      {studio.producerRole}
                    </span>
                  </div>
                </div>
                <span className="type-mono-sm text-primary">{studio.badge}</span>
              </figcaption>
            </figure>
          </div>
        </div>

        <ol className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {howItWorks.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-lowest p-4"
            >
              <span className="type-mono-sm text-primary">STEP {i + 1}</span>
              <h3 className="type-title-md font-display text-on-surface">{step.title}</h3>
              <p className="type-body-sm text-on-surface-variant">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Testimonials */

/** Hidden in production until real, permissioned testimonials are approved (PRD §5.1.7). */
export function Testimonials() {
  const items = visible(testimonials);
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="testimonials-title"
      className="border-y border-outline-variant bg-surface-container-low py-12 lg:py-section"
    >
      <div className="page-container flex flex-col gap-8">
        <SectionTitle
          id="testimonials-title"
          title="Trusted by Growing Channels"
          body="Feedback from creators who rely on VicSmart for weekly production."
        />
        <ul className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {items.map((t) => (
            <li key={t.name}>
              <figure className="flex h-full flex-col justify-between gap-6 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
                <div className="flex flex-col gap-4">
                  <p className="flex items-center gap-1 text-warning">
                    <span className="sr-only">{t.rating} out of 5 stars</span>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} aria-hidden className="size-4.5 fill-current" />
                    ))}
                  </p>
                  <blockquote className="type-body-md text-pretty text-on-surface">
                    “{t.quote}”
                  </blockquote>
                </div>
                <figcaption className="flex items-center gap-4 border-t border-outline-variant pt-4">
                  <Avatar src={t.avatar} name={t.name} size="size-11" />
                  <div>
                    <span className="block type-title-md font-display text-on-surface">
                      {t.name}
                    </span>
                    <span className="block type-body-sm text-on-surface-variant">{t.role}</span>
                  </div>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Brand slider */

/** Hidden in production until brands are confirmed (PRD §5.1.8). */
export function Brands() {
  const names = visible(brandSlides.flat()).map((b) => b.name);
  if (names.length === 0) return null;
  return <BrandSlider brands={names} />;
}

/* ------------------------------------------------------------------------ FAQ */

export function HomeFaq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-16 bg-surface py-12 lg:py-section"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 md:px-6">
        <SectionTitle
          id="faq-title"
          title="Frequently Asked Questions"
          body="Quick answers on ordering, revisions, and payments."
        />
        <div className="flex flex-col gap-2">
          {homeFaqs.map((f, i) => (
            <details
              key={f.q}
              open={i === 0}
              className="group rounded-md border border-outline-variant bg-surface-container-lowest p-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm type-title-md font-display text-on-surface focus-ring [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <ChevronDown
                  aria-hidden
                  className="size-5 shrink-0 text-on-surface-variant transition-transform duration-(--duration-state) group-open:rotate-180"
                />
              </summary>
              <p className="pt-2 type-body-md text-on-surface-variant">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Final CTA */

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-deep-navy py-12 text-dark-on-surface">
      <div className="page-container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="flex max-w-2xl flex-col gap-1">
          <h2 id="cta-title" className="type-headline-lg text-balance text-dark-on-surface">
            {finalCta.title}
          </h2>
          <p className="type-body-md text-dark-on-surface-variant">{finalCta.body}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ButtonLink href="/get-started" className="h-auto px-6 py-3">
            Get Started
          </ButtonLink>
          <ButtonLink
            href="/#services"
            className="h-auto border border-dark-outline-variant bg-transparent px-6 py-3 text-dark-on-surface hover:bg-dark-surface-container-high active:bg-dark-surface-container-high"
          >
            Explore Services
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- Helpers */

function Avatar({ src, name, size }: { src: string | null; name: string; size: string }) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={44}
        height={44}
        className={`${size} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${size} grid shrink-0 place-items-center rounded-full bg-surface-container-high text-on-surface-variant`}
    >
      <UserRound className="size-1/2" />
    </span>
  );
}
