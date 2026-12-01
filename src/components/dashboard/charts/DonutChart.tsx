import React from "react";

export interface DonutSlice {
  label: string;
  value: number;
  /** Tailwind stroke class for the arc */
  stroke: string;
  /** Tailwind background class for the legend dot */
  dot: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  formatValue?: (n: number) => string;
}

const R = 15.9155; // circumference = 100

export function DonutChart({ slices, centerLabel, centerValue, formatValue }: DonutChartProps): React.JSX.Element {
  const total = slices.reduce((a, s) => a + s.value, 0);
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5">
      <svg viewBox="0 0 42 42" className="size-40 shrink-0" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
        <circle cx="21" cy="21" r={R} fill="none" strokeWidth="5" className="stroke-neutral-100 dark:stroke-neutral-800" />
        {total > 0 &&
          slices.map((s) => {
            const pct = (s.value / total) * 100;
            const el = (
              <circle
                key={s.label}
                cx="21"
                cy="21"
                r={R}
                fill="none"
                strokeWidth="5"
                strokeDasharray={`${Math.max(pct - 0.6, 0)} ${100 - Math.max(pct - 0.6, 0)}`}
                strokeDashoffset={25 - offset}
                className={s.stroke}
              >
                <title>{`${s.label}: ${formatValue ? formatValue(s.value) : s.value}`}</title>
              </circle>
            );
            offset += pct;
            return el;
          })}
        <text x="21" y="20.5" textAnchor="middle" className="fill-foreground text-[5.5px] font-bold">
          {centerValue}
        </text>
        <text x="21" y="26" textAnchor="middle" className="fill-neutral-500 text-[3px]">
          {centerLabel}
        </text>
      </svg>
      <ul className="grid w-full gap-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${s.dot}`} aria-hidden="true" />
              <span className="capitalize text-neutral-600 dark:text-neutral-300">{s.label}</span>
            </span>
            <span className="font-semibold tabular-nums">
              {formatValue ? formatValue(s.value) : s.value}
              <span className="ml-2 text-xs font-normal text-neutral-400">
                {total > 0 ? `${Math.round((s.value / total) * 100)}%` : "0%"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
