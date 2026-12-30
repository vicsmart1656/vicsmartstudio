import "server-only";
import { db } from "@/lib/db";

/*
 * Victor's Paystack account settles in naira only. Prices stay in USD on the
 * site; at checkout a USD order is charged in NGN at the rate Victor sets in
 * Studio settings. Earnings are still counted in the order's own currency.
 */

export const CHARGE_CURRENCY = "NGN";

/** Bounds that catch typos (e.g. 15 or 1500000) without guessing the market. */
export const RATE_MIN = 100;
export const RATE_MAX = 100_000;

export async function nairaRate(): Promise<{ ngnPerUsd: number; updatedAt: Date | null } | null> {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", ngnPerUsd: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { ngnPerUsd: true, ngnRateUpdatedAt: true },
  });
  return admin?.ngnPerUsd
    ? { ngnPerUsd: admin.ngnPerUsd, updatedAt: admin.ngnRateUpdatedAt }
    : null;
}

export class RateMissingError extends Error {
  constructor() {
    super("RATE_MISSING");
  }
}

/** What Paystack is asked to charge for a price: minor units (kobo) in NGN. */
export async function chargeFor(priceCents: number, currency: string) {
  const c = currency.toUpperCase();
  if (c === CHARGE_CURRENCY) return { amount: priceCents, currency: c, ngnPerUsd: null };
  if (c !== "USD") throw new Error(`Can't charge ${c}`);
  const rate = await nairaRate();
  if (!rate) throw new RateMissingError();
  // cents × (naira per dollar) = kobo, since both are hundredths.
  return {
    amount: priceCents * rate.ngnPerUsd,
    currency: CHARGE_CURRENCY,
    ngnPerUsd: rate.ngnPerUsd,
  };
}
