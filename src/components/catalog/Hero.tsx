"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Camera,
  Flame,
  Gem,
  Glasses,
  Heart,
  Play,
  ShoppingBag,
  Sparkles,
  Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { HERO_AUTOPLAY_MS, HERO_SLIDES } from "@/constants/hero";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resolveProductType } from "@/lib/product-type";
import type { Product } from "@/types/product";

/** Two floating icon tiles per slide, like the sticker cards around the model. */
const FLOAT_ICONS: readonly (readonly [LucideIcon, LucideIcon])[] = [
  [Gem, Sparkles],
  [Glasses, Sun],
  [Heart, Sparkles],
  [Camera, Heart],
];

interface HeroProps {
  products: Product[];
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Hero({ products }: HeroProps): React.JSX.Element {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const total = HERO_SLIDES.length;
  const slide = HERO_SLIDES[index];
  const [IconA, IconB] = FLOAT_ICONS[index % FLOAT_ICONS.length];

  const go = useCallback((next: number): void => setIndex((next + total) % total), [total]);

  // Two products that match the slide appear as glass tags on the model.
  const matching = slide.tagTypes
    ? products.filter((p) => slide.tagTypes?.includes(resolveProductType(p)))
    : products;
  const pool = matching.length >= 2 ? matching : products;
  const tags = pool.length > 0 ? [pool[index % pool.length], pool[(index + 1) % pool.length]] : [];

  // Autoplay. Restarts after every slide change, so manual navigation resets the timer.
  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % total), HERO_AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, total]);

  // Entrance animation for the new slide, plus a gentle float on the icon tiles.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo("[data-hero=text]", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 0)
        .fromTo("[data-hero=panel]", { scale: 0.94, opacity: 0.3 }, { scale: 1, opacity: 1, duration: 0.7 }, 0)
        .fromTo("[data-hero=model]", { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 }, 0.1)
        .fromTo("[data-hero=tag]", { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.12 }, 0.4);
      gsap.to("[data-hero=float]", {
        y: -10,
        duration: 2.2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        stagger: 0.5,
      });
    }, root);
    return () => ctx.revert();
  }, [index]);

  return (
    <section
      ref={root}
      className="relative mx-auto w-full max-w-7xl overflow-hidden px-4 py-8 sm:px-6 lg:px-8 lg:py-12"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Soft background glow */}
      <div
        className="pointer-events-none absolute -right-24 top-10 -z-10 size-96 rounded-full bg-brand-200/50 blur-3xl dark:bg-brand-500/15"
        aria-hidden="true"
      />

      <div key={slide.id} className="grid items-center gap-2 lg:grid-cols-2 lg:gap-6" aria-live="polite">
        {/* ── Left: copy ── */}
        <div className="flex flex-col items-start">
          <div data-hero="text" className="relative mb-3 flex items-center gap-3">
            <p className="font-script text-3xl text-brand-500 dark:text-brand-300 sm:text-4xl">{slide.eyebrow}</p>
            <CurvedArrow className="hidden h-8 w-16 text-sky-400 sm:block" />
          </div>

          <h1 data-hero="text" className="font-serif text-4xl font-bold leading-[1.1] text-foreground sm:text-5xl lg:text-6xl">
            {slide.headline.map((line, i) => (
              <span key={line} className="block">
                {line}
                {i === slide.headline.length - 1 && (
                  <Flame className="ml-2 inline size-7 -translate-y-1 fill-orange-400 text-orange-500 sm:size-9" aria-hidden="true" />
                )}
              </span>
            ))}
          </h1>

          <p data-hero="text" className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {slide.description}
          </p>

          <div data-hero="text" className="mt-8 flex flex-wrap items-center gap-6">
            <Button
              asChild
              size="lg"
              className="h-14 bg-gradient-to-r from-brand-300 to-brand-600 px-8 text-base shadow-[0_14px_30px_-8px] shadow-brand-500/60 hover:from-brand-400 hover:to-brand-700"
            >
              <Link href={slide.cta.href}>
                {slide.cta.label}
                <ArrowRight />
              </Link>
            </Button>
            <Link href="/#shop" className="group flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-card text-foreground shadow-lg transition-transform group-hover:scale-105">
                <Play className="size-4 fill-current" />
              </span>
              <span className="font-serif text-sm font-semibold text-foreground underline underline-offset-4">Browse Collection</span>
            </Link>
          </div>

          {/* Slider controls */}
          <div data-hero="text" className="mt-10 flex items-center gap-4">
            <Button variant="ghost" size="icon" className="size-9 border border-border" onClick={() => go(index - 1)} aria-label="Previous slide">
              <ChevronLeft />
            </Button>
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
              {HERO_SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}: ${s.eyebrow}`}
                  onClick={() => go(i)}
                  className={cn(
                    "h-2.5 rounded-full transition-all",
                    i === index ? "w-8 bg-brand-500" : "w-2.5 bg-brand-200 hover:bg-brand-300 dark:bg-brand-800 dark:hover:bg-brand-700",
                  )}
                />
              ))}
            </div>
            <Button variant="ghost" size="icon" className="size-9 border border-border" onClick={() => go(index + 1)} aria-label="Next slide">
              <ChevronRight />
            </Button>
          </div>
        </div>

        {/* ── Right: colored panel, model breaking out of the top ── */}
        <div className="relative mx-auto h-[400px] w-full max-w-xl sm:h-[480px] lg:h-[520px] lg:max-w-none">
          <div
            data-hero="panel"
            className={cn(
              "absolute inset-x-0 bottom-0 top-16 overflow-hidden rounded-tl-[4rem] rounded-tr-[1.5rem] rounded-bl-[1.5rem] rounded-br-[4rem] bg-gradient-to-br shadow-2xl shadow-brand-500/30",
              slide.panelClass,
            )}
          >
            <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0_26px,rgb(255_255_255/0.16)_26px_52px)]" aria-hidden="true" />
          </div>

          {/* Model: overflows the panel at the top, clipped at the bottom edge */}
          <div
            data-hero="model"
            className="absolute inset-x-0 bottom-0 top-0 flex items-end justify-center [clip-path:inset(-30%_-30%_0_-30%)]"
          >
            <Image
              src={slide.image.src}
              alt={slide.image.alt}
              width={slide.image.width}
              height={slide.image.height}
              priority={index === 0}
              sizes="(max-width: 1024px) 90vw, 560px"
              className="h-[96%] w-auto max-w-none object-contain object-bottom drop-shadow-2xl"
            />
          </div>

          {/* Floating icon tiles */}
          <div data-hero="float" className="absolute left-[6%] top-[22%] z-10">
            <div className="flex size-16 -rotate-6 items-center justify-center rounded-2xl bg-card shadow-xl">
              <IconA className="size-8 text-brand-500" aria-hidden="true" />
            </div>
          </div>
          <div data-hero="float" className="absolute right-[2%] top-[6%] z-10">
            <div className="flex size-20 rotate-6 items-center justify-center rounded-3xl bg-card shadow-xl">
              <IconB className="size-10 text-brand-500" aria-hidden="true" />
            </div>
          </div>

          {/* Glass product tags */}
          <div className="absolute bottom-[14%] left-[3%] z-10 flex flex-col gap-4 sm:left-[6%]">
            {tags.map((p, i) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                data-hero="tag"
                className={cn(
                  "flex items-center gap-3 rounded-2xl bg-white/40 p-2 pr-5 text-foreground shadow-lg backdrop-blur-md transition-transform hover:scale-105 dark:bg-black/35 dark:text-white",
                  i === 1 && "ml-10",
                )}
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-white/80 text-brand-600 dark:bg-white/20 dark:text-white">
                  <ShoppingBag className="size-4" />
                </span>
                <span className="text-xs font-semibold leading-tight">
                  <span className="block max-w-28 truncate">{p.name}</span>
                  <span className="block opacity-80">${p.price.toFixed(2)}</span>
                </span>
              </Link>
            ))}
          </div>

          <CurvedArrow className="absolute -bottom-6 -left-2 hidden h-24 w-24 -rotate-[100deg] text-brand-300 lg:block" />
        </div>
      </div>
    </section>
  );
}

function CurvedArrow({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg viewBox="0 0 64 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 4 C 26 2, 52 8, 58 26" />
      <path d="M50 22 L58 27 L60 17" />
    </svg>
  );
}
