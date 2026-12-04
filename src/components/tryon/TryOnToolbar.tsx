"use client";
import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ADJUST_LIMITS } from "@/constants/tryon";
import { cn } from "@/lib/utils";
import type { TryOnAdjustments } from "@/types/tryon";

interface TryOnToolbarProps {
  adjustments: TryOnAdjustments;
  onChange: (next: TryOnAdjustments) => void;
  onReset: () => void;
  hidden: boolean;
  onToggleHidden: () => void;
  onSnapshot: () => void;
  disabled: boolean;
}

const ROTATION_AXES = [
  { key: "rotationX", label: "Rotate X", hint: "Tip forward or back" },
  { key: "rotationY", label: "Rotate Y", hint: "Turn left or right" },
  { key: "rotationZ", label: "Rotate Z", hint: "Tilt sideways" },
] as const satisfies readonly { key: keyof TryOnAdjustments; label: string; hint: string }[];

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

interface IconButtonProps {
  label: string;
  onClick: () => void;
  disabled: boolean;
  pressed?: boolean;
  children: React.ReactNode;
}

function IconButton({ label, onClick, disabled, pressed, children }: IconButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4",
        pressed
          ? "border-brand-500 bg-brand-500 text-white"
          : "border-brand-200 bg-white text-brand-600 hover:border-brand-500 hover:bg-brand-50",
      )}
    >
      {children}
    </button>
  );
}

interface SliderRowProps {
  label: string;
  /** Short explanation shown as a tooltip and read by screen readers. */
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
  decrease: React.ReactNode;
  increase: React.ReactNode;
  disabled: boolean;
}

function SliderRow({ label, hint, value, min, max, step, display, onChange, decrease, increase, disabled }: SliderRowProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-2" title={hint}>
      <span className="w-16 shrink-0 text-xs font-semibold text-muted-foreground">{label}</span>
      <IconButton label={`Decrease ${label.toLowerCase()}`} onClick={() => onChange(clamp(value - step * 2, min, max))} disabled={disabled}>
        {decrease}
      </IconButton>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={hint ? `${label}: ${hint}` : label}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-brand-500 disabled:opacity-40"
      />
      <IconButton label={`Increase ${label.toLowerCase()}`} onClick={() => onChange(clamp(value + step * 2, min, max))} disabled={disabled}>
        {increase}
      </IconButton>
      <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{display}</span>
    </div>
  );
}

/** Fine-tuning tools for the try-on: size, tilt, position, compare, reset and photo. */
export function TryOnToolbar({
  adjustments,
  onChange,
  onReset,
  hidden,
  onToggleHidden,
  onSnapshot,
  disabled,
}: TryOnToolbarProps): React.JSX.Element {
  const { scale, offset, rotation } = ADJUST_LIMITS;
  const move = (dx: number, dy: number): void =>
    onChange({
      ...adjustments,
      offsetX: clamp(adjustments.offsetX + dx * offset.step, offset.min, offset.max),
      offsetY: clamp(adjustments.offsetY + dy * offset.step, offset.min, offset.max),
    });

  return (
    <div className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="flex flex-col gap-2">
        <SliderRow
          label="Size"
          value={adjustments.scale}
          {...scale}
          display={`${Math.round(adjustments.scale * 100)}%`}
          onChange={(v) => onChange({ ...adjustments, scale: v })}
          decrease={<ZoomOut />}
          increase={<ZoomIn />}
          disabled={disabled}
        />
        {ROTATION_AXES.map(({ key, label, hint }) => (
          <SliderRow
            key={key}
            label={label}
            hint={hint}
            value={adjustments[key]}
            {...rotation}
            display={`${Math.round((adjustments[key] * 180) / Math.PI)}°`}
            onChange={(v) => onChange({ ...adjustments, [key]: v })}
            decrease={<RotateCcw />}
            increase={<RotateCw />}
            disabled={disabled}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Move product">
          <span />
          <IconButton label="Move up" onClick={() => move(0, 1)} disabled={disabled}><ArrowUp /></IconButton>
          <span />
          <IconButton label="Move left" onClick={() => move(-1, 0)} disabled={disabled}><ArrowLeft /></IconButton>
          <IconButton label="Move down" onClick={() => move(0, -1)} disabled={disabled}><ArrowDown /></IconButton>
          <IconButton label="Move right" onClick={() => move(1, 0)} disabled={disabled}><ArrowRight /></IconButton>
        </div>
        <div className="flex flex-col gap-1">
          <IconButton label={hidden ? "Show product" : "Hide product to compare"} pressed={hidden} onClick={onToggleHidden} disabled={disabled}>
            {hidden ? <EyeOff /> : <Eye />}
          </IconButton>
          <IconButton label="Reset fit" onClick={onReset} disabled={disabled}><Undo2 /></IconButton>
          <IconButton label="Save photo" onClick={onSnapshot} disabled={disabled}><Download /></IconButton>
        </div>
      </div>
    </div>
  );
}
