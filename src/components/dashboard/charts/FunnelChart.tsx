import React from "react";
import { formatInteger, formatPercent } from "@/lib/format";

export interface FunnelStep {
  label: string;
  value: number;
}

const SHADES = ["fill-brand-300", "fill-brand-400", "fill-brand-500", "fill-brand-700"];

export function FunnelChart({ steps }: { steps: FunnelStep[] }): React.JSX.Element {
  const top = Math.max(steps[0]?.value ?? 0, 1);
  return (
    <ul className="grid gap-3">
      {steps.map((step, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        return (
          <li key={step.label}>
            <div className="mb-1 flex items-baseline justify-between text-sm">
              <span className="font-medium">{step.label}</span>
              <span className="tabular-nums">
                <span className="font-semibold">{formatInteger(step.value)}</span>
                {prev !== null && prev > 0 && (
                  <span className="ml-2 text-xs text-neutral-400">{formatPercent(step.value / prev)} of previous</span>
                )}
              </span>
            </div>
            <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-4 w-full" role="img" aria-label={`${step.label}: ${step.value}`}>
              <rect width="100" height="6" rx="2" className="fill-neutral-100 dark:fill-neutral-800" />
              <rect width={(step.value / top) * 100} height="6" rx="2" className={SHADES[i % SHADES.length]} />
            </svg>
          </li>
        );
      })}
    </ul>
  );
}
