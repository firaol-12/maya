import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { RANGES, type RangeDays } from "@/lib/dashboard/range";

interface RangeSelectorProps {
  active: RangeDays;
  /** Extra query params to keep, e.g. a status filter. */
  params?: Record<string, string>;
}

export function RangeSelector({ active, params = {} }: RangeSelectorProps): React.JSX.Element {
  return (
    <nav aria-label="Date range" className="inline-flex rounded-full border border-border bg-card p-1 text-xs font-semibold">
      {RANGES.map((r) => {
        const query = new URLSearchParams({ ...params, range: String(r) }).toString();
        return (
          <Link
            key={r}
            href={`?${query}`}
            aria-current={r === active ? "true" : undefined}
            className={cn(
              "rounded-full px-3.5 py-1.5 transition-colors",
              r === active ? "bg-brand-500 text-white" : "text-neutral-600 hover:bg-brand-50 dark:text-neutral-300 dark:hover:bg-brand-500/15",
            )}
          >
            {r} days
          </Link>
        );
      })}
    </nav>
  );
}
