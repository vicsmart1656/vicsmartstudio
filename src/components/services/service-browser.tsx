"use client";

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SearchX } from "lucide-react";
import { cn } from "@/lib/cn";
import { GigCard, type GigCardData } from "./gig-card";

export type BrowserGig = GigCardData & { category: string; keywords: string };

type Props = {
  gigs: BrowserGig[];
  categories: { value: string; label: string }[];
};

const sorts = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

type Sort = (typeof sorts)[number]["value"];

/**
 * Search + category + sort over the service grid. State lives in the URL
 * (`?q=&category=&sort=`) so results are shareable and the homepage search
 * can deep-link here. Filtering is client-side: the catalogue is small.
 */
export function ServiceBrowser({ gigs, categories }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "all";
  const sort: Sort = sorts.some((s) => s.value === params.get("sort"))
    ? (params.get("sort") as Sort)
    : "recommended";
  const [draft, setDraft] = useState(q);

  function update(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === "" || v === "all" || v === "recommended") sp.delete(k);
      else sp.set(k, v);
    }
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = gigs.filter(
      (g) =>
        (category === "all" || g.category === category) &&
        terms.every((t) => g.keywords.includes(t)),
    );
    if (sort === "price-asc") list.sort((a, b) => a.fromCents - b.fromCents);
    if (sort === "price-desc") list.sort((a, b) => b.fromCents - a.fromCents);
    return list;
  }, [gigs, q, category, sort]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-3 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q: draft.trim() });
            }}
            className="flex flex-1 items-center gap-2 rounded-base border border-outline bg-surface-container-lowest pl-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
          >
            <label htmlFor="service-search" className="sr-only">
              Search services
            </label>
            <Search aria-hidden className="size-4.5 shrink-0 text-on-surface-variant" />
            <input
              id="service-search"
              type="search"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (e.target.value === "") update({ q: null });
              }}
              placeholder="Search editing, thumbnails, SEO…"
              className="h-10 min-w-0 flex-1 bg-transparent type-body-md text-on-surface outline-none placeholder:text-on-surface-variant"
            />
            <button
              type="submit"
              className="m-1 h-8 rounded-sm bg-primary px-3 type-label-lg text-on-primary focus-ring hover:bg-primary-hover"
            >
              Search
            </button>
          </form>

          <label className="flex items-center gap-2">
            <span className="type-label-md whitespace-nowrap text-on-surface-variant">Sort by</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
              className="h-10 rounded-base border border-outline bg-surface-container-lowest px-3 type-body-md text-on-surface focus-ring"
            >
              {sorts.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {[{ value: "all", label: "All services" }, ...categories].map((c) => {
            const active = category === c.value;
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={active}
                onClick={() => update({ category: c.value })}
                className={cn(
                  "h-8 rounded-full border px-3.5 type-label-md focus-ring transition-colors",
                  active
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant bg-surface-container-lowest text-on-surface hover:border-outline hover:bg-surface-container-low",
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="type-body-sm text-on-surface-variant">
        {results.length === gigs.length
          ? `${gigs.length} services`
          : `${results.length} of ${gigs.length} services${q ? ` matching “${q}”` : ""}`}
      </p>

      {results.length > 0 ? (
        <ServiceGrid gigs={results} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center">
          <SearchX aria-hidden className="size-8 text-on-surface-variant" />
          <p className="type-title-md text-on-surface">No services match that search</p>
          <p className="max-w-sm type-body-sm text-on-surface-variant">
            Try a different word or category, or request a custom offer below.
          </p>
          <button
            type="button"
            onClick={() => {
              setDraft("");
              update({ q: null, category: null, sort: null });
            }}
            className="mt-1 type-label-lg text-primary underline-offset-4 focus-ring hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export function ServiceGrid({ gigs }: { gigs: GigCardData[] }) {
  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {gigs.map((g, i) => (
        <li key={g.slug}>
          <GigCard gig={g} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
