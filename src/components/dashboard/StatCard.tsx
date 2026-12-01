import React from "react";
import { DeltaBadge } from "@/components/dashboard/DeltaBadge";
import { Sparkline } from "@/components/dashboard/charts/Sparkline";

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  change?: number | null;
  invertChange?: boolean;
  trend?: number[];
  note?: string;
}

export function StatCard({ label, value, icon, change, invertChange, trend, note }: StatCardProps): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-500">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300 [&_svg]:size-4">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="flex items-center gap-2">
          {change !== undefined && <DeltaBadge change={change} invert={invertChange} />}
          {note && <span className="text-xs text-neutral-400">{note}</span>}
        </div>
        {trend && trend.length > 1 && <Sparkline values={trend} />}
      </div>
    </div>
  );
}
