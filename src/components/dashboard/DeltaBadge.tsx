import React from "react";
import { cn } from "@/lib/utils";

interface DeltaBadgeProps {
  /** Fractional change, e.g. 0.12 for +12%. null means no baseline. */
  change: number | null;
  /** Set when a decrease is good (for example ad spend per sale). */
  invert?: boolean;
}

export function DeltaBadge({ change, invert = false }: DeltaBadgeProps): React.JSX.Element {
  if (change === null) {
    return <span className="text-xs text-neutral-400">New</span>;
  }
  const up = change > 0;
  const flat = Math.abs(change) < 0.0005;
  const good = flat ? null : invert ? !up : up;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
        good === null && "bg-neutral-100 text-neutral-500 dark:bg-neutral-800",
        good === true && "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        good === false && "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
      )}
    >
      <span aria-hidden="true">{flat ? "–" : up ? "▲" : "▼"}</span>
      {Math.abs(change * 100).toFixed(1)}%
      <span className="sr-only">{flat ? "no change" : up ? "increase" : "decrease"} versus previous period</span>
    </span>
  );
}
