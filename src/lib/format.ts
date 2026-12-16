/** Format an integer amount in minor units (cents) as currency. Whole amounts drop the decimals. */
export function formatMoney(cents: number, currency = "USD", locale = "en-US") {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
