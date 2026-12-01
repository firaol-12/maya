export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export interface DateRange {
  days: RangeDays;
  from: Date;
  to: Date;
  prevFrom: Date;
}

export function parseRange(value: string | string[] | undefined): DateRange {
  const raw = Number(Array.isArray(value) ? value[0] : value);
  const days: RangeDays = RANGES.find((r) => r === raw) ?? 30;
  const to = new Date();
  to.setUTCHours(0, 0, 0, 0);
  to.setUTCDate(to.getUTCDate() + 1); // exclusive end: tomorrow 00:00 UTC
  const from = new Date(to.getTime() - days * 86_400_000);
  const prevFrom = new Date(from.getTime() - days * 86_400_000);
  return { days, from, to, prevFrom };
}
