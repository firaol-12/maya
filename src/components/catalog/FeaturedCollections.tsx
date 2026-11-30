"use client";
import React from "react";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { FEATURED_COLLECTIONS } from "@/constants";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/ui/SectionHeading";

const PILL_TINTS = [
  "bg-brand-200 text-brand-900 dark:bg-brand-500 dark:text-white",
  "bg-amber-300 text-amber-950 dark:bg-amber-400 dark:text-amber-950",
  "bg-stone-200 text-stone-900 dark:bg-stone-300 dark:text-stone-900",
  "bg-stone-500 text-white dark:bg-stone-500 dark:text-white",
] as const;

export function FeaturedCollections(): React.JSX.Element {
  const scrollRef = useRef<HTMLDivElement>(null);


  return (
    <section className="px-4 sm:px-6 lg:px-8 py-10 max-w-7xl mx-auto w-full" aria-label="Featured collections">
      <SectionHeading title="Premium Shades" />
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible"
        style={{ scrollbarWidth: "none" }}
      >
        {FEATURED_COLLECTIONS.map((col, i) => (
          <Link
            key={col.value}
            href={`/#shop?category=${col.value}`}
            className={cn(
              "flex-shrink-0 snap-start",
              "flex items-center gap-3 px-4 py-3",
              PILL_TINTS[i % PILL_TINTS.length],
              "rounded-full dark:ring-1 dark:ring-white/15 transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95",
              "min-w-[200px] lg:min-w-0"
            )}
          >
            <div className="w-12 h-12 rounded-full overflow-hidden bg-background flex-shrink-0 shadow-sm">
              <Image src={col.image} alt={col.label} width={48} height={48} className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-bold">{col.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
