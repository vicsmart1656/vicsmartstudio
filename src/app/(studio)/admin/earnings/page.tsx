import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Landmark, TrendingUp, Wallet } from "lucide-react";
import { Card, FilterTabs } from "@/components/orders/order-parts";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import {
  balance,
  earnedThisMonth,
  earningCurrencies,
  earningsHistory,
  monthlyEarnings,
  providerName,
  yearTotals,
  type HistoryFilter,
} from "@/lib/earnings";
import { formatDate, formatMoney } from "@/lib/format";
import { toneClasses } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";
import { PayoutMethods, PayoutRowActions, RevenueChart, WithdrawButton } from "./earnings-client";

export const metadata: Metadata = { title: "Earnings · Studio" };

const FILTERS: Record<HistoryFilter, string> = {
  all: "All",
  successful: "Successful",
  pending: "Pending",
};
const PAGE = 25;

export default function EarningsPage({ searchParams }: PageProps<"/admin/earnings">) {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="type-headline-lg text-on-surface">Earnings</h1>
        <p className="type-body-md text-on-surface-variant">
          What you&apos;ve earned, what you can withdraw, and every payment and payout.
        </p>
      </header>
      <Suspense
        fallback={<p className="type-body-md text-on-surface-variant">Loading earnings…</p>}
      >
        <Earnings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Earnings({ searchParams }: Pick<PageProps<"/admin/earnings">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const currencies = await earningCurrencies();
  const currency = currencies.find((c) => c === str(sp.currency)?.toUpperCase()) ?? currencies[0];
  const range = str(sp.range) === "12" ? 12 : 6;
  const filter: HistoryFilter =
    (str(sp.show) as HistoryFilter) in FILTERS ? (str(sp.show) as HistoryFilter) : "all";
  const limit = Math.min(Math.max(Number(str(sp.limit)) || PAGE, PAGE), 500);

  const [bal, month, year, chart, history, methodRows] = await Promise.all([
    balance(currency),
    earnedThisMonth(currency),
    yearTotals(currency),
    monthlyEarnings(currency, range),
    earningsHistory(currency, filter, limit),
    db.payoutMethod.findMany({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
  ]);
  const methods = methodRows.map((m) => ({
    id: m.id,
    provider: m.provider,
    providerName: providerName(m.provider),
    label: m.label,
    isDefault: m.isDefault,
  }));
  const money = (c: number) => formatMoney(c, currency);
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date());

  const href = (over: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    const all = {
      currency: currencies.length > 1 ? currency : undefined,
      range,
      show: filter,
      ...over,
    };
    if (all.currency) q.set("currency", String(all.currency));
    if (all.range !== 6) q.set("range", String(all.range));
    if (all.show !== "all") q.set("show", String(all.show));
    if ("limit" in over && over.limit) q.set("limit", String(over.limit));
    const s = q.toString();
    return s ? `/admin/earnings?${s}` : "/admin/earnings";
  };

  const change =
    month.previousCents > 0
      ? Math.round(((month.cents - month.previousCents) / month.previousCents) * 1000) / 10
      : null;

  return (
    <div className="flex flex-col gap-6">
      {currencies.length > 1 && (
        <nav aria-label="Currency" className="flex gap-2">
          {currencies.map((c) => (
            <Link
              key={c}
              href={href({ currency: c })}
              aria-current={c === currency ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 type-label-lg focus-ring",
                c === currency
                  ? "border-primary bg-primary-container/40 text-primary"
                  : "border-outline-variant text-on-surface-variant hover:text-on-surface",
              )}
            >
              {c}
            </Link>
          ))}
        </nav>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat
          icon={Wallet}
          label="Available to withdraw"
          value={money(bal.availableCents)}
          note={
            bal.pendingPayoutCents
              ? `${money(bal.pendingPayoutCents)} in pending withdrawals`
              : "From completed orders"
          }
          action={
            <WithdrawButton
              availableCents={bal.availableCents}
              currency={currency}
              methods={methods}
              size="sm"
            />
          }
        />
        <Stat
          icon={TrendingUp}
          label={`Earned in ${monthName}`}
          value={money(month.cents)}
          note={
            change === null
              ? `${month.orders} completed ${month.orders === 1 ? "order" : "orders"}`
              : `${change >= 0 ? "+" : ""}${change}% vs last month`
          }
        />
        <Stat
          icon={Landmark}
          label={`Total earnings (${year.year})`}
          value={money(year.cents)}
          note={
            year.averageCents
              ? `Avg. order value ${money(year.averageCents)}`
              : "No completed orders yet"
          }
        />
      </ul>
      <p className="-mt-2 type-body-sm text-on-surface-variant">
        {money(bal.inProgressCents)} is in active orders and becomes available when clients approve
        the work. Amounts are before Paystack fees.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="type-title-lg text-on-surface">Monthly earnings</h2>
              <p className="type-body-sm text-on-surface-variant">
                Completed orders, last {range} months · {money(chart.totalCents)}
              </p>
            </div>
            <nav
              aria-label="Chart range"
              className="flex rounded-base border border-outline-variant p-0.5"
            >
              {[6, 12].map((r) => (
                <Link
                  key={r}
                  href={href({ range: r })}
                  scroll={false}
                  aria-current={r === range ? "page" : undefined}
                  className={cn(
                    "rounded-[6px] px-3 py-1 type-label-md focus-ring",
                    r === range
                      ? "bg-primary-container/40 text-primary"
                      : "text-on-surface-variant",
                  )}
                >
                  {r} months
                </Link>
              ))}
            </nav>
          </div>
          <RevenueChart months={chart.months} currency={currency} />
        </Card>

        <Card title="Earnings by service">
          <p className="-mt-2 type-body-sm text-on-surface-variant">Last {range} months</p>
          {chart.services.length ? (
            <ul className="flex flex-col gap-4">
              {chart.services.slice(0, 6).map((s) => (
                <li key={s.title} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 type-body-sm">
                    <span className="truncate text-on-surface">{s.title}</span>
                    <span className="shrink-0 text-on-surface-variant tabular-nums">
                      {money(s.cents)} · {Math.round(s.share * 100)}%
                    </span>
                  </div>
                  <div aria-hidden className="h-2 rounded-full bg-surface-container-high">
                    <div
                      className="h-full min-w-1 rounded-full bg-primary"
                      style={{ width: `${s.share * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="type-body-sm text-on-surface-variant">
              Nothing completed in this period yet.
            </p>
          )}
          <Link
            href="/admin/services"
            className="mt-auto type-label-lg text-primary hover:underline"
          >
            Manage service pricing
          </Link>
        </Card>
      </div>

      <Card title="Payout methods">
        <p className="-mt-2 type-body-sm text-on-surface-variant">
          Where you withdraw to. Withdrawals happen in Payoneer, Raenest or your bank; record them
          here to keep your balance right.
        </p>
        <PayoutMethods methods={methods} />
      </Card>

      <Card title="Payment and payout history">
        <FilterTabs
          label="Show"
          active={filter}
          tabs={(Object.keys(FILTERS) as HistoryFilter[]).map((k) => ({
            key: k,
            label: FILTERS[k],
          }))}
          hrefFor={(k) => href({ show: k })}
        />
        {history.rows.length === 0 ? (
          <p className="type-body-md text-on-surface-variant">
            {filter === "all"
              ? "Payments from clients and your withdrawals will be listed here."
              : `Nothing ${FILTERS[filter].toLowerCase()} right now.`}
          </p>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left">
              <thead className="border-b border-outline-variant type-label-md text-on-surface-variant">
                <tr>
                  <th scope="col" className="px-6 py-2 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Activity
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-2 text-right font-semibold">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant type-body-sm">
                {history.rows.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-6 py-3 whitespace-nowrap text-on-surface-variant">
                      {formatDate(r.date)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-start gap-2">
                        {r.kind === "payment" ? (
                          <ArrowDownLeft
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0 text-success"
                          />
                        ) : (
                          <ArrowUpRight
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0 text-on-surface-variant"
                          />
                        )}
                        <div className="flex flex-col gap-0.5">
                          {r.href ? (
                            <Link
                              href={r.href}
                              className="text-on-surface hover:text-primary hover:underline"
                            >
                              {r.title}
                            </Link>
                          ) : (
                            <span className="text-on-surface">{r.title}</span>
                          )}
                          {r.detail && <span className="text-on-surface-variant">{r.detail}</span>}
                          {r.payoutId && r.status === "PENDING" && (
                            <div className="mt-1">
                              <PayoutRowActions payoutId={r.payoutId} />
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <HistoryStatus status={r.status} kind={r.kind} />
                    </td>
                    <td
                      className={cn(
                        "px-6 py-3 text-right whitespace-nowrap tabular-nums",
                        r.status === "CANCELLED"
                          ? "text-on-surface-variant line-through"
                          : "text-on-surface",
                      )}
                    >
                      {r.cents > 0 ? "+" : "−"}
                      {money(Math.abs(r.cents))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {history.more && (
          <Link
            href={href({ limit: limit + PAGE })}
            scroll={false}
            className="self-center type-label-lg text-primary hover:underline"
          >
            Show more
          </Link>
        )}
      </Card>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  note,
  action,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
  note: string;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="type-label-lg text-on-surface-variant">{label}</span>
        <Icon aria-hidden className="size-5 text-primary" />
      </div>
      <span className="type-headline-md font-mono text-on-surface tabular-nums">{value}</span>
      <div className="flex items-center justify-between gap-3">
        <span className="type-body-sm text-on-surface-variant">{note}</span>
        {action}
      </div>
    </li>
  );
}

function HistoryStatus({
  status,
  kind,
}: {
  status: "PENDING" | "SUCCESSFUL" | "CANCELLED";
  kind: "payment" | "payout";
}) {
  const meta = {
    PENDING: {
      label: "Pending",
      tone: "warning" as const,
      title:
        kind === "payment"
          ? "Paid; available once the client approves the work"
          : "Waiting to arrive",
    },
    SUCCESSFUL: {
      label: "Successful",
      tone: "success" as const,
      title: kind === "payment" ? "Earned" : "Received",
    },
    CANCELLED: { label: "Cancelled", tone: "neutral" as const, title: "Didn't go through" },
  }[status];
  return (
    <span className="flex flex-col gap-0.5">
      <span
        className={cn("self-start rounded-full px-2 py-0.5 type-label-sm", toneClasses[meta.tone])}
      >
        {meta.label}
      </span>
      <span className="type-body-sm text-on-surface-variant">{meta.title}</span>
    </span>
  );
}
