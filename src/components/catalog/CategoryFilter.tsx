"use client";
import React from "react";
import { PRODUCT_TYPES } from "@/constants";
import { cn } from "@/lib/utils";

interface CategoryFilterProps {
  type: string;
  category: string;
  onTypeChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
}

const TYPE_ICONS: Record<string, React.JSX.Element> = {
  all: <AllIcon />,
  glasses: <GlassesIcon />,
  hat: <HatIcon />,
  necklace: <NecklaceIcon />,
  earrings: <EarringsIcon />,
};

const TABS = [{ label: "All", value: "all" }, ...PRODUCT_TYPES.map((t) => ({ label: t.label, value: t.value }))];

export function CategoryFilter({ type, category, onTypeChange, onCategoryChange }: CategoryFilterProps): React.JSX.Element {
  const activeType = PRODUCT_TYPES.find((t) => t.value === type);
  return (
    <div>
      <div
        className="flex gap-2 sm:gap-3 overflow-x-auto pb-2 justify-between"
        style={{ scrollbarWidth: "none" }}
        role="tablist"
        aria-label="Filter products by type"
      >
        {TABS.map((tab) => {
          const isActive = type === tab.value;
          return (
            <button
              key={tab.value}
              role="tab"
              aria-selected={isActive}
              onClick={() => onTypeChange(tab.value)}
              className="flex-shrink-0 flex flex-1 min-w-16 flex-col items-center gap-2 text-xs font-semibold text-brand-500 dark:text-brand-300 transition-colors"
            >
              <span
                className={cn(
                  "flex size-14 items-center justify-center rounded-full border-2 transition-all",
                  isActive
                    ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/20 dark:text-brand-200"
                    : "border-transparent text-brand-400 hover:bg-brand-50 dark:border-border dark:bg-card dark:text-brand-300 dark:hover:bg-brand-500/20"
                )}
              >
                {TYPE_ICONS[tab.value]}
              </span>
              <span className={cn(isActive ? "text-foreground" : "")}>{tab.label}</span>
              <span className={cn("h-0.5 w-6 rounded-full bg-brand-500 dark:bg-brand-300 transition-opacity", isActive ? "opacity-100" : "opacity-0")} />
            </button>
          );
        })}
      </div>

      {activeType && (
        <div
          className="mt-4 flex flex-wrap justify-center gap-2"
          role="group"
          aria-label={`${activeType.label} styles`}
        >
          {[{ label: `All ${activeType.label.toLowerCase()}`, value: "all" }, ...activeType.categories].map((c) => (
            <button
              key={c.value}
              aria-pressed={category === c.value}
              onClick={() => onCategoryChange(c.value)}
              className={cn(
                "rounded-full border-2 px-4 py-1.5 text-xs font-semibold transition-colors",
                category === c.value
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-brand-200 text-brand-500 hover:bg-brand-50 dark:border-border dark:text-brand-300 dark:hover:bg-brand-500/20"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AllIcon(): React.JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="5" r="2" /><circle cx="12" cy="5" r="2" /><circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
      <circle cx="5" cy="19" r="2" /><circle cx="12" cy="19" r="2" /><circle cx="19" cy="19" r="2" />
    </svg>
  );
}
function GlassesIcon(): React.JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="13" r="4" /><circle cx="17" cy="13" r="4" />
      <path d="M11 13h2M3 12l-1-3M21 12l1-3" />
    </svg>
  );
}

function HatIcon(): React.JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 16a7 7 0 0 1 14 0Z" />
      <path d="M2 18h20" />
    </svg>
  );
}

function NecklaceIcon(): React.JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5c0 8 4 12 8 12s8-4 8-12" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

function EarringsIcon(): React.JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="5" r="1" /><path d="M7 6v5" /><circle cx="7" cy="15" r="3" />
      <circle cx="17" cy="5" r="1" /><path d="M17 6v5" /><circle cx="17" cy="15" r="3" />
    </svg>
  );
}
