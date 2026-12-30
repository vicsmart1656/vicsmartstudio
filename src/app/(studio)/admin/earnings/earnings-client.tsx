"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";

/* ------------------------------------------------------- Monthly chart */

export type MonthPoint = {
  key: string;
  label: string;
  longLabel: string;
  cents: number;
  orders: number;
};

/** One series (earned per month), so one hue and no legend; hover or focus a bar for its value. */
export function RevenueChart({ months, currency }: { months: MonthPoint[]; currency: string }) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(...months.map((m) => m.cents), 0);
  const top = niceCeil(max);
  const ticks = top ? [0, top / 2, top] : [0];
  const shown = months.find((m) => m.key === active);
  const last = months.at(-1);

  return (
    <figure className="flex flex-col gap-3">
      <div
        className="flex h-6 items-baseline gap-2 type-body-sm text-on-surface-variant"
        aria-live="polite"
      >
        {shown ? (
          <>
            <span className="text-on-surface">{shown.longLabel}</span>
            <span className="type-title-md text-on-surface tabular-nums">
              {formatMoney(shown.cents, currency)}
            </span>
            <span>
              · {shown.orders} completed {shown.orders === 1 ? "order" : "orders"}
            </span>
          </>
        ) : (
          <span>Hover or tab to a month for details.</span>
        )}
      </div>
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div
          aria-hidden
          className="relative h-48 w-14 type-label-sm text-on-surface-variant tabular-nums"
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${100 - (top ? (t / top) * 100 : 0)}%` }}
            >
              {compactMoney(t, currency)}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={cn(
                "absolute inset-x-0 border-t",
                t === 0 ? "border-outline" : "border-outline-variant/60",
              )}
              style={{ top: `${100 - (top ? (t / top) * 100 : 0)}%` }}
            />
          ))}
          <ol className="absolute inset-0 flex items-end gap-0.5">
            {months.map((m) => {
              const h = top ? (m.cents / top) * 100 : 0;
              const isActive = active === m.key;
              return (
                <li key={m.key} className="flex h-full min-w-0 flex-1 justify-center">
                  <button
                    type="button"
                    aria-label={`${m.longLabel}: ${formatMoney(m.cents, currency)}, ${m.orders} completed orders`}
                    onMouseEnter={() => setActive(m.key)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(m.key)}
                    onBlur={() => setActive(null)}
                    className="group flex h-full w-full max-w-16 items-end justify-center rounded-base focus-ring"
                  >
                    <span
                      className={cn(
                        "w-3/5 max-w-10 rounded-t-[4px] transition-colors",
                        m.key === last?.key ? "bg-primary" : "bg-primary/70",
                        isActive && "bg-primary-hover",
                        m.cents > 0 && "min-h-1",
                      )}
                      style={{ height: `${h}%` }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <span />
        <ol aria-hidden className="mt-2 flex gap-0.5 type-label-md text-on-surface-variant">
          {months.map((m, i) => (
            <li
              key={m.key}
              className={cn(
                "min-w-0 flex-1 overflow-hidden text-center",
                m.key === active && "text-on-surface",
                // 12 labels don't fit on a phone: label every other month there.
                months.length > 6 && i % 2 === 1 && "max-sm:invisible",
              )}
            >
              {m.label}
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>Earned per month ({currency})</caption>
          <thead>
            <tr>
              <th>Month</th>
              <th>Earned</th>
              <th>Completed orders</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key}>
                <td>{m.longLabel}</td>
                <td>{formatMoney(m.cents, currency)}</td>
                <td>{m.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

function niceCeil(cents: number) {
  if (cents <= 0) return 0;
  const units = cents / 100;
  const pow = 10 ** Math.floor(Math.log10(units));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= units)! * pow;
  return Math.round(step * 100);
}

function compactMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100);
}
