import type { HeroSlide } from "@/types/hero";

export const HERO_AUTOPLAY_MS = 6000;

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: "trendy",
    eyebrow: "Trendy Collection",
    headline: ["Let's Create", "your Own Style"],
    description: "Style is something each of us already has. Try glasses, hats and jewelry on live with your webcam and find yours.",
    cta: { label: "Start Shopping", href: "/#shop" },
    image: { src: "/images/hero/model-1.webp", width: 882, height: 1000, alt: "Woman in a red jacket and red sunglasses" },
    panelClass: "from-sky-300 to-sky-500 dark:from-sky-500 dark:to-sky-700",
  },
  {
    id: "summer",
    eyebrow: "Summer Collection",
    headline: ["Shades Made", "for the Sun"],
    description: "Bold lenses, light frames and UV400 protection. Pick a pair that works from beach to city.",
    cta: { label: "Shop Sunglasses", href: "/#shop" },
    image: { src: "/images/hero/model-2.webp", width: 587, height: 1000, alt: "Woman in a black dress wearing sunglasses" },
    panelClass: "from-brand-300 to-brand-500 dark:from-brand-500 dark:to-brand-700",
  },
  {
    id: "fresh",
    eyebrow: "Fresh Arrivals",
    headline: ["Accessories that", "Fit Your Style"],
    description: "New glasses, hats, necklaces and earrings. See each one on you before it ever reaches your cart.",
    cta: { label: "See What's New", href: "/#shop" },
    image: { src: "/images/hero/model-3.webp", width: 910, height: 1000, alt: "Smiling woman in a pink top and tinted glasses" },
    panelClass: "from-amber-200 to-amber-400 dark:from-amber-500 dark:to-amber-700",
  },
  {
    id: "tryon",
    eyebrow: "Virtual Try-On",
    headline: ["Try It On", "Before You Buy"],
    description: "Your camera stays in your browser. Nothing is recorded or uploaded, and you get to look first.",
    cta: { label: "Try It Virtually", href: "/#shop" },
    image: { src: "/images/hero/model-4.webp", width: 512, height: 1000, alt: "Woman in a wide hat and black blazer" },
    panelClass: "from-violet-300 to-violet-500 dark:from-violet-500 dark:to-violet-700",
  },
];
