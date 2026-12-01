"use client";

import { formatCurrencyCompact, formatInteger } from "@/lib/format";
import React, { useEffect, useId, useRef, useState } from "react";

export interface AreaPoint {
  label: string;
  value: number;
}

interface AreaChartProps {
  data: AreaPoint[];
  /** A plain string, because this is a client component and functions cannot cross from server pages. */
  valueFormat: "currency" | "integer";
  ariaLabel: string;
  className?: string;
}

const H = 260;
const PAD = { top: 12, right: 16, bottom: 28, left: 52 };

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Dependency-free SVG area chart. Hover a column to read the exact value. */
export function AreaChart({ data, valueFormat, ariaLabel, className }: AreaChartProps): React.JSX.Element {
  const formatValue = (n: number): string =>
    valueFormat === "currency" ? formatCurrencyCompact(n) : formatInteger(Math.round(n));
  const gradientId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);

  // Render at the real pixel width so text stays the same size on every screen.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = (): void => setW(Math.max(Math.round(el.clientWidth), 240));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const x = (i: number): number => PAD.left + i * step;
  const y = (v: number): number => PAD.top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = data.length
    ? `${line} L${x(data.length - 1).toFixed(1)},${PAD.top + innerH} L${x(0).toFixed(1)},${PAD.top + innerH} Z`
    : "";
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(innerW / 80))));

  return (
    <div ref={wrapRef} className={className ?? "relative h-[260px] w-full min-w-0 text-brand-500"}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="absolute left-0 top-0 block">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(max * t)}
            y2={y(max * t)}
            className="stroke-neutral-200 dark:stroke-neutral-700"
            strokeDasharray="3 4"
          />
          <text x={PAD.left - 8} y={y(max * t) + 4} textAnchor="end" className="fill-neutral-500 text-[11px]">
            {formatValue(max * t)}
          </text>
        </g>
      ))}
      {area && <path d={area} fill={`url(#${gradientId})`} />}
      {line && <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {data.map((d, i) =>
        i % labelEvery === 0 ? (
          <text key={d.label} x={x(i)} y={H - 8} textAnchor="middle" className="fill-neutral-500 text-[11px]">
            {d.label}
          </text>
        ) : null,
      )}
      {data.map((d, i) => (
        <g key={`hit-${d.label}`} className="group">
          <rect
            x={x(i) - Math.max(step, 6) / 2}
            y={PAD.top}
            width={Math.max(step, 6)}
            height={innerH}
            className="fill-transparent group-hover:fill-brand-500/10"
          >
            <title>{`${d.label}: ${formatValue(d.value)}`}</title>
          </rect>
          <circle cx={x(i)} cy={y(d.value)} r="4" className="fill-card stroke-current opacity-0 group-hover:opacity-100" strokeWidth="2" />
        </g>
      ))}
    </svg>
    </div>
  );
}
