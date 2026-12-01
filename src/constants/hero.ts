import type { HeroSlide } from "@/types/hero";

export const HERO_AUTOPLAY_MS = 6000;

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: "pearls",
    eyebrow: "Pearl Collection",
    headline: ["Pearls & Gold,", "Made to Glow"],
    description: "Necklaces and earrings with a classic shine. See how each piece sits on you before you buy it.",
    cta: { label: "Shop Jewelry", href: "/?type=necklace#shop" },
    image: { src: "/images/hero/pearls.webp", width: 647, height: 1200, alt: "Woman in a cream blouse wearing pearl earrings, a layered pearl necklace and a pearl bracelet" },
    panelClass: "from-violet-300 to-violet-500 dark:from-violet-500 dark:to-violet-700",
    tagTypes: ["necklace", "earrings"],
  },
  {
    id: "shades",
    eyebrow: "Summer Shades",
    headline: ["Shades Made", "for the Sun"],
    description: "Bold lenses, light frames and UV400 protection. Pick a pair that works from beach to city.",
    cta: { label: "Shop Sunglasses", href: "/?type=glasses#shop" },
    image: { src: "/images/hero/sunglasses.webp", width: 659, height: 868, alt: "Woman in a red turtleneck wearing red tinted sunglasses" },
    panelClass: "from-amber-200 to-amber-400 dark:from-amber-500 dark:to-amber-700",
    tagTypes: ["glasses"],
  },
  {
    id: "hats",
    eyebrow: "Hat Collection",
    headline: ["Hats with", "Attitude"],
    description: "From fedoras to caps. Try one on live with your webcam and find the fit that feels like you.",
    cta: { label: "Shop Hats", href: "/?type=hat#shop" },
    image: { src: "/images/hero/hat-fedora.webp", width: 618, height: 685, alt: "Smiling man in a tan fedora, glasses and a dark turtleneck" },
    panelClass: "from-brand-300 to-brand-500 dark:from-brand-500 dark:to-brand-700",
    tagTypes: ["hat"],
  },
  {
    id: "tryon",
    eyebrow: "Virtual Try-On",
    headline: ["Try It On", "Before You Buy"],
    description: "Your camera stays in your browser. Nothing is recorded or uploaded, and you get to look first.",
    cta: { label: "Try It Virtually", href: "/#shop" },
    image: { src: "/images/hero/evening.webp", width: 456, height: 1012, alt: "Woman in a black dress with a wide-brim hat, sunglasses and pearl jewelry" },
    panelClass: "from-sky-300 to-sky-500 dark:from-sky-500 dark:to-sky-700",
  },
];
