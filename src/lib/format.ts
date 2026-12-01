const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const currencyCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("en-US");

export const formatCurrency = (n: number): string => currency.format(n);
export const formatCurrencyCompact = (n: number): string => currencyCompact.format(n);
export const formatCompact = (n: number): string => compact.format(n);
export const formatInteger = (n: number): string => integer.format(n);
export const formatPercent = (n: number, digits = 1): string => `${(n * 100).toFixed(digits)}%`;

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function formatShortDay(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export const orderNumber = (n: number): string => `#${1000 + n}`;

/** Percent change from previous to current, or null when there is nothing to compare. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}
