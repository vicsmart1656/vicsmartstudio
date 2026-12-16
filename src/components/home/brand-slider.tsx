"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * "Trusted by" brand strip: a frosted-glass oval track (Apple-style glassmorphism)
 * holding glass pills that glide in a continuous loop.
 *
 * Accessibility:
 *  - Motion pauses on hover and keyboard focus, and via the pause button (WCAG 2.2.2).
 *  - With prefers-reduced-motion the loop is disabled and the row scrolls manually.
 *  - The duplicated loop copy is aria-hidden so screen readers hear each brand once.
 */
export function BrandSlider({ brands }: { brands: string[] }) {
  const [paused, setPaused] = useState(false);
  // Repeat short lists so one copy always overflows the track and the loop stays seamless.
  const base = brands.length < 8 ? [...brands, ...brands] : brands;

  return (
    <section
      aria-labelledby="brands-title"
      className="relative overflow-hidden border-b border-outline-variant bg-surface-container-lowest py-12"
    >
      {/* Soft colour wash behind the glass so the blur has something to refract */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_120%_at_15%_50%,rgb(29_78_216/0.16),transparent_70%),radial-gradient(35%_120%_at_85%_50%,rgb(255_181_156/0.22),transparent_70%),radial-gradient(30%_100%_at_50%_50%,rgb(183_196_255/0.25),transparent_70%)]"
      />

      <div className="relative page-container flex flex-col items-center gap-6">
        <h2
          id="brands-title"
          className="type-label-md tracking-wider text-on-surface-variant uppercase"
        >
          Trusted by creators &amp; teams working with
        </h2>

        {/* Glass oval track */}
        <div
          className="group/track relative w-full max-w-5xl min-w-0 rounded-full border border-white/70 bg-white/45 p-2 shadow-[0_8px_32px_-8px_rgb(19_27_46/0.18),inset_0_1px_0_0_rgb(255_255_255/0.9),inset_0_-1px_0_0_rgb(19_27_46/0.04)] backdrop-blur-xl backdrop-saturate-150"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* Specular highlight across the top half of the oval */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-6 top-0 h-1/2 rounded-t-full bg-linear-to-b from-white/60 to-transparent"
          />

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 overflow-hidden rounded-full mask-x-from-90% mask-x-to-100% motion-reduce:overflow-x-auto">
              <div
                className={cn(
                  "flex w-max animate-marquee gap-3 py-1 motion-reduce:animate-none",
                  paused && "[animation-play-state:paused]",
                )}
              >
                <BrandRow names={base} />
                <BrandRow names={base} hidden />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play brand animation" : "Pause brand animation"}
              aria-pressed={paused}
              className="relative grid size-10 shrink-0 place-items-center rounded-full border border-white/80 bg-white/70 text-on-surface-variant shadow-[inset_0_1px_0_0_rgb(255_255_255/0.9),0_2px_8px_-2px_rgb(19_27_46/0.15)] focus-ring backdrop-blur-md transition-colors duration-(--duration-state) hover:text-on-surface motion-reduce:hidden"
            >
              {paused ? (
                <Play aria-hidden className="size-4 fill-current" />
              ) : (
                <Pause aria-hidden className="size-4 fill-current" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandRow({ names, hidden = false }: { names: string[]; hidden?: boolean }) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 gap-3 motion-reduce:[&[aria-hidden]]:hidden"
    >
      {names.map((name, i) => (
        <li
          key={`${name}-${i}`}
          className="rounded-full border border-white/80 bg-white/60 px-6 py-2.5 font-display text-[16px] font-semibold whitespace-nowrap text-on-surface-variant shadow-[inset_0_1px_0_0_rgb(255_255_255/0.95),0_1px_3px_0_rgb(19_27_46/0.08)] backdrop-blur-md transition-colors duration-(--duration-state) hover:text-on-surface"
        >
          {name}
        </li>
      ))}
    </ul>
  );
}
