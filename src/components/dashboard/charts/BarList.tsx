import React from "react";

export interface BarItem {
  label: string;
  value: number;
  hint?: string;
}

interface BarListProps {
  items: BarItem[];
  formatValue: (n: number) => string;
  barClass?: string;
}

/** Ranked horizontal bars. Each bar is an SVG rect, so no inline styles are needed. */
export function BarList({ items, formatValue, barClass = "fill-brand-500" }: BarListProps): React.JSX.Element {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{item.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              {formatValue(item.value)}
              {item.hint && <span className="ml-2 text-xs font-normal text-neutral-400">{item.hint}</span>}
            </span>
          </div>
          <svg viewBox="0 0 100 3" preserveAspectRatio="none" className="h-2 w-full" role="img" aria-label={`${item.label}: ${formatValue(item.value)}`}>
            <rect width="100" height="3" rx="1.5" className="fill-neutral-100 dark:fill-neutral-800" />
            <rect width={(item.value / max) * 100} height="3" rx="1.5" className={barClass} />
          </svg>
        </li>
      ))}
    </ul>
  );
}
