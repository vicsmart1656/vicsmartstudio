"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Accessible accordion (WAI-ARIA disclosure pattern): each header is a real <button>
 * with aria-expanded/aria-controls, operable with Enter/Space, with a visible focus ring.
 * Multiple panels may be open at once.
 */
export function Accordion({
  items,
  headingLevel = 3,
  defaultOpen = [],
  className,
}: {
  items: readonly { id?: string; title: ReactNode; content: ReactNode }[];
  headingLevel?: 2 | 3 | 4;
  defaultOpen?: number[];
  className?: string;
}) {
  const baseId = useId();
  const [open, setOpen] = useState<Set<number>>(() => new Set(defaultOpen));
  const Heading = `h${headingLevel}` as const;

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div
      className={cn("divide-y divide-outline-variant border-y border-outline-variant", className)}
    >
      {items.map((item, i) => {
        const isOpen = open.has(i);
        const buttonId = `${baseId}-btn-${i}`;
        const panelId = `${baseId}-panel-${i}`;
        return (
          <div key={item.id ?? i}>
            <Heading className="m-0">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className="flex w-full items-center justify-between gap-6 rounded-base py-5 text-left type-title-lg text-on-surface focus-ring transition-colors hover:text-primary"
              >
                <span>{item.title}</span>
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0 text-on-surface-variant transition-transform duration-(--duration-enter) ease-(--ease-standard)",
                    isOpen && "rotate-180 text-primary",
                  )}
                />
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="animate-fade-in pb-6"
            >
              <div className="max-w-3xl type-body-md text-on-surface-variant">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
