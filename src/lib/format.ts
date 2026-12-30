/** Format an integer amount in minor units (cents) as currency. Whole amounts drop the decimals. */
export function formatMoney(cents: number, currency = "USD", locale = "en-US") {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // "₦155,000" rather than "NGN 155,000"; "$" stays "$".
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

/** "16 Dec 2026" (date only) or "16 Dec 2026, 14:05" with time. */
export function formatDate(date: Date, withTime = false, locale = "en-GB") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  }).format(date);
}
