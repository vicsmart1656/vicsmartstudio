"use client";

import { useId, useRef, useState } from "react";
import { ArrowRight, Check, Clock, RefreshCw } from "lucide-react";
import { cn } from "@/lib/cn";

export type PanelPackage = {
  tier: string;
  tierLabel: string;
  title: string;
  description: string;
  price: string;
  delivery: string;
  revisions: string;
  deliverables: string[];
};

/**
 * Package selector (design: tabs Basic / Standard / Premium). Shows only the
 * tiers that exist; with a single package the tab bar is omitted.
 * Ordering opens with checkout (M4): until then the CTA is disabled.
 */
export function PackagePanel({
  packages,
  orderingOpen,
}: {
  packages: PanelPackage[];
  orderingOpen: boolean;
}) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const pkg = packages[active];

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const last = packages.length - 1;
    const next =
      e.key === "ArrowRight"
        ? i === last
          ? 0
          : i + 1
        : e.key === "ArrowLeft"
          ? i === 0
            ? last
            : i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section
      aria-label="Packages"
      className="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm"
    >
      {packages.length > 1 && (
        <div
          role="tablist"
          aria-label="Package tiers"
          className="grid grid-flow-col border-b border-outline-variant"
        >
          {packages.map((p, i) => (
            <button
              key={p.tier}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${id}-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={i === active}
              aria-controls={`${id}-panel`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "h-12 border-b-2 type-label-lg focus-ring transition-colors focus-visible:-outline-offset-2",
                i === active
                  ? "border-primary bg-surface-container-lowest text-primary"
                  : "border-transparent bg-surface-container-low text-on-surface-variant hover:text-on-surface",
              )}
            >
              {p.tierLabel}
            </button>
          ))}
        </div>
      )}

      <div
        id={`${id}-panel`}
        role={packages.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={packages.length > 1 ? `${id}-tab-${active}` : undefined}
        className="flex flex-col gap-4 p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="type-title-lg text-on-surface">{pkg.title}</h2>
          <p className="type-headline-sm text-on-surface tabular-nums">{pkg.price}</p>
        </div>
        {pkg.description && (
          <p className="type-body-sm text-on-surface-variant">{pkg.description}</p>
        )}

        <ul className="flex flex-wrap gap-x-4 gap-y-1 type-mono-sm text-on-surface">
          <li className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-4" />
            {pkg.delivery}
          </li>
          <li className="flex items-center gap-1.5">
            <RefreshCw aria-hidden className="size-4" />
            {pkg.revisions}
          </li>
        </ul>

        {pkg.deliverables.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {pkg.deliverables.map((d) => (
              <li key={d} className="flex items-start gap-2 type-body-sm text-on-surface">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                {d}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          disabled={!orderingOpen}
          aria-describedby={orderingOpen ? undefined : `${id}-soon`}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-base bg-deep-navy type-label-lg text-white focus-ring transition-colors hover:bg-on-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          Continue ({pkg.price})
          <ArrowRight aria-hidden className="size-4" />
        </button>
        {!orderingOpen && (
          <p id={`${id}-soon`} className="-mt-2 text-center type-body-sm text-on-surface-variant">
            Online ordering opens soon.
          </p>
        )}
      </div>
    </section>
  );
}
