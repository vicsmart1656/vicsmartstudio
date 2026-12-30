import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { chargeFor, RateMissingError } from "@/lib/exchange";
import { formatMoney } from "@/lib/format";
import { deliveryLabel, packageLabel } from "@/lib/services";
import { requireClient } from "@/lib/session";
import { paymentsMode } from "@/lib/paystack";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage({
  params,
  searchParams,
}: PageProps<"/portal/checkout/[slug]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading checkout…</p>}>
      <Checkout params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Checkout({
  params,
  searchParams,
}: Pick<PageProps<"/portal/checkout/[slug]">, "params" | "searchParams">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const tier = typeof sp.tier === "string" ? sp.tier.toUpperCase() : "BASIC";
  await requireClient(`/portal/checkout/${slug}?tier=${tier}`);

  const service = await db.service.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      packages: { where: { isActive: true } },
      requirements: { orderBy: { sortOrder: "asc" } },
    },
  });
  const pkg = service?.packages.find((p) => p.tier === tier) ?? service?.packages[0];
  if (!service || !pkg) notFound();

  const monthly = service.billing === "MONTHLY";
  const price = formatMoney(pkg.priceCents, pkg.currency);
  const mode = paymentsMode();
  // What Paystack will actually charge (naira at Victor's rate for USD prices).
  const charge =
    mode === "paystack"
      ? await chargeFor(pkg.priceCents, pkg.currency).catch((e) => {
          if (e instanceof RateMissingError) return null;
          throw e;
        })
      : null;
  const charged =
    charge && charge.currency !== pkg.currency.toUpperCase()
      ? formatMoney(charge.amount, charge.currency)
      : null;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/portal/services/${service.slug}`}
        className="flex items-center gap-1 self-start rounded-sm type-label-lg text-on-surface-variant focus-ring hover:text-primary"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Back to service
      </Link>
      <h1 className="type-headline-md text-on-surface">Checkout</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CheckoutForm
            slug={service.slug}
            tier={pkg.tier}
            price={price}
            simulated={mode === "simulated"}
            requirements={service.requirements.map((r) => ({
              question: r.question,
              type: r.type,
              options: r.options,
              required: r.required,
            }))}
          />
        </div>

        <aside className="lg:col-span-5">
          <section
            aria-labelledby="summary-title"
            className="sticky top-24 flex flex-col gap-4 rounded-lg border border-white/80 glass p-6"
          >
            <h2 id="summary-title" className="type-title-lg text-on-surface">
              Order summary
            </h2>
            <div className="flex flex-col gap-1">
              <p className="type-title-md text-on-surface">{service.title}</p>
              <p className="type-body-sm text-on-surface-variant">
                {packageLabel(pkg.tier, pkg.title)} package
              </p>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 type-body-sm text-on-surface">
              <li className="flex items-center gap-1.5">
                <Clock aria-hidden className="size-4" />
                {deliveryLabel(pkg)}
              </li>
              <li className="flex items-center gap-1.5">
                <RefreshCw aria-hidden className="size-4" />
                {pkg.revisionLimit === 1 ? "1 revision" : `${pkg.revisionLimit} revisions`}
              </li>
            </ul>
            {pkg.deliverables.length > 0 && (
              <ul className="flex flex-col gap-1.5 border-t border-outline-variant pt-4">
                {pkg.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2 type-body-sm text-on-surface">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                    {d}
                  </li>
                ))}
              </ul>
            )}
            <dl className="flex items-baseline justify-between border-t border-outline-variant pt-4">
              <dt className="type-title-md text-on-surface">Total{monthly && " (first month)"}</dt>
              <dd className="type-headline-sm text-on-surface tabular-nums">{price}</dd>
            </dl>
            {charged && (
              <p className="-mt-2 text-right type-body-sm text-on-surface-variant">
                You&apos;ll pay <strong className="text-on-surface">{charged}</strong> in naira on
                Paystack (₦{charge!.ngnPerUsd!.toLocaleString("en-US")} = $1).
              </p>
            )}
            <p className="flex items-start gap-2 type-body-sm text-on-surface-variant">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              {mode === "paystack"
                ? "Secure payment by Paystack: card, bank transfer or USSD. VicSmart never sees your card details."
                : "Payments are in test mode on this computer: no real money moves."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
