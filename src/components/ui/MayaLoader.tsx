"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface MayaLoaderProps {
  /** When this turns false the loader fades out and is removed. */
  visible?: boolean;
  label?: string;
  /** `overlay` fills its positioned parent; `fullscreen` covers the viewport. */
  variant?: "overlay" | "fullscreen";
  className?: string;
}

const FADE_MS = 300;

/** Branded loading state: the Maya mark inside a spinning brand ring. */
export function MayaLoader({
  visible = true,
  label = "Loading…",
  variant = "overlay",
  className,
}: MayaLoaderProps): React.JSX.Element | null {
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  // Keep the loader mounted while it fades out, then remove it.
  useEffect(() => {
    if (visible) return;
    const t = window.setTimeout(() => setMounted(false), FADE_MS);
    return () => window.clearTimeout(t);
  }, [visible]);

  if (!mounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={cn(
        "z-20 flex flex-col items-center justify-center gap-5 bg-brand-50/95 transition-opacity duration-300",
        variant === "fullscreen" ? "fixed inset-0 z-50" : "absolute inset-0",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
        className,
      )}
    >
      <div className="relative flex h-28 w-28 items-center justify-center">
        <span className="absolute inset-2 animate-ping rounded-full bg-brand-200 opacity-60" aria-hidden="true" />
        <svg className="absolute inset-0 h-full w-full animate-spin" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" fill="none" strokeWidth="6" className="stroke-brand-100" />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="70 213"
            className="stroke-brand-500"
          />
        </svg>
        <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white shadow-md">
          <Image src="/brand/maya-favicon.svg" alt="" width={64} height={64} className="h-16 w-16 animate-pulse" priority />
        </div>
      </div>
      <p className="max-w-xs px-4 text-center text-sm font-semibold text-brand-600">{label}</p>
    </div>
  );
}
