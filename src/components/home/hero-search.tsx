"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/**
 * Fiverr-style service search: opens the catalogue filtered by the query.
 */
export function HeroSearch({ label, placeholder }: { label: string; placeholder: string }) {
  const router = useRouter();

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q")?.toString().trim();
        router.push(q ? `/services?q=${encodeURIComponent(q)}` : "/services");
      }}
      className="flex w-full max-w-xl items-center gap-1.5 rounded-full bg-white p-1.5 shadow-lg focus-within:ring-2 focus-within:ring-dark-primary"
    >
      <label htmlFor="hero-search" className="sr-only">
        {label}
      </label>
      <Search aria-hidden className="ml-3 size-5 shrink-0 text-on-surface-variant" />
      <input
        id="hero-search"
        name="q"
        type="search"
        autoComplete="off"
        placeholder={placeholder}
        className="h-11 min-w-0 flex-1 bg-transparent px-1 type-body-lg text-on-surface outline-none placeholder:text-on-surface-variant [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        className="h-11 shrink-0 rounded-full bg-primary px-5 type-label-lg text-on-primary focus-ring transition-colors hover:bg-primary-hover sm:px-6"
      >
        Search
      </button>
    </form>
  );
}
