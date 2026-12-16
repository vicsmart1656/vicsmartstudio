"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = { mp4: string; webm: string; poster: string; children?: React.ReactNode };

/**
 * Decorative background video for the hero.
 *
 * - The poster is a normal `next/image` (fast first paint, and the only thing
 *   phones and reduced-motion users get: the video is never requested there).
 * - On wider screens the video is attached after mount, muted and looping, and
 *   fades in over the poster once it can play.
 * - A pause/play control satisfies WCAG 2.2.2 (moving content > 5 s).
 * - `children` are extra decorative layers (overlays) drawn above the media.
 */
export function HeroVideo({ mp4, webm, poster, children }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(wide.matches && !reduce.matches);
    update();
    wide.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  }

  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-10">
        <Image
          src={poster}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center]"
        />

        {enabled && (
          <video
            ref={ref}
            aria-hidden
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            poster={poster}
            onCanPlay={() => setReady(true)}
            className={cn(
              "absolute inset-0 size-full object-cover object-[70%_center] opacity-0 transition-opacity duration-700",
              ready && "opacity-100",
            )}
          >
            <source src={webm} type="video/webm" />
            <source src={mp4} type="video/mp4" />
          </video>
        )}
        {children}
      </div>

      {enabled && (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={paused}
          aria-label={paused ? "Play background video" : "Pause background video"}
          className="absolute right-4 bottom-4 z-20 grid size-10 place-items-center rounded-full border border-white/30 bg-white/15 text-white shadow-sm focus-ring backdrop-blur-md transition-colors hover:bg-white/25 lg:right-6 lg:bottom-6"
        >
          {paused ? (
            <Play aria-hidden className="size-4 translate-x-px" />
          ) : (
            <Pause aria-hidden className="size-4" />
          )}
        </button>
      )}
    </>
  );
}
