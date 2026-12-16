import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, ListChecks, MessagesSquare } from "lucide-react";
import { HeroSearch } from "@/components/home/hero-search";
import { HeroVideo } from "@/components/home/hero-video";
import { hero, heroStats, services, trustSignals, visible } from "@/content/site";

const trustIcons = {
  verified: BadgeCheck,
  task: ListChecks,
  forum: MessagesSquare,
  schedule: Clock,
} as const;

/**
 * Homepage hero: a full-bleed background video (marketplace-style) with the
 * headline, a service search and popular chips on the left and the studio's
 * trust signals along the bottom.
 */
export function Hero() {
  const stats = visible(heroStats);
  const signals = visible(trustSignals);
  const popular = hero.popular
    .map((slug) => services.find((s) => s.slug === slug))
    .filter((s) => s !== undefined);

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-deep-navy"
    >
      {/* Media + legibility overlays (decorative) */}
      <HeroVideo {...hero.video}>
        <div className="absolute inset-0 bg-deep-navy/70 md:bg-transparent md:bg-linear-to-r md:from-deep-navy/90 md:via-deep-navy/55 md:via-45% md:to-deep-navy/0 md:to-75%" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-deep-navy/80 to-transparent" />
      </HeroVideo>

      <div className="page-container flex min-h-[560px] flex-col justify-between gap-10 pt-12 pb-6 lg:min-h-[max(640px,calc(100svh-4rem))] lg:pt-20 lg:pb-8">
        <div className="flex max-w-2xl flex-col gap-6">
          <p className="inline-flex items-center gap-2 self-start rounded-full border border-white/25 bg-white/10 px-3 py-1.5 backdrop-blur-md">
            <span aria-hidden className="inline-block size-2 rounded-full bg-success" />
            <span className="type-label-md text-white">{hero.availability}</span>
          </p>

          <h1 id="hero-title" className="type-display-lg text-balance text-white">
            {hero.title}
          </h1>
          <p className="max-w-xl type-body-lg text-pretty text-white/85">{hero.body}</p>

          <HeroSearch label={hero.searchLabel} placeholder={hero.searchPlaceholder} />

          <div className="flex flex-wrap items-center gap-2">
            <span className="type-label-md text-white/75">Popular:</span>
            {popular.map((s) => (
              <Link
                key={s.slug}
                href={`/services/${s.slug}`}
                className="inline-flex items-center gap-1 rounded-full border border-white/35 px-3 py-1 type-label-md text-white focus-ring transition-colors hover:bg-white hover:text-deep-navy"
              >
                {s.title}
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            ))}
          </div>

          {stats.length > 0 && (
            <dl className="grid max-w-md grid-cols-3 gap-4 border-t border-white/20 pt-4">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse gap-1">
                  <dt className="type-body-sm text-white/75">{s.label}</dt>
                  <dd className="type-headline-sm text-white tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {signals.length > 0 && (
          <ul
            aria-label="Studio guarantees"
            className="flex flex-wrap items-center gap-x-8 gap-y-3 pr-14"
          >
            {signals.map((s) => {
              const Icon = trustIcons[s.icon];
              return (
                <li key={s.title} className="flex items-center gap-2 text-white">
                  <Icon aria-hidden className="size-4.5 shrink-0 text-dark-primary" />
                  <span className="type-label-lg">{s.title}</span>
                  <span className="hidden type-body-sm text-white/70 xl:inline">· {s.body}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
