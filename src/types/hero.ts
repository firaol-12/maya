import type { ProductType } from "@/types/product";

export interface HeroSlide {
  id: string;
  eyebrow: string;
  /** Headline lines, rendered on separate lines. */
  headline: readonly string[];
  description: string;
  cta: { label: string; href: string };
  image: { src: string; width: number; height: number; alt: string };
  /** Full Tailwind class string for the colored panel behind the model. */
  panelClass: string;
  /** Product types whose items appear as tags on the model. Omit to show any. */
  tagTypes?: readonly ProductType[];
}
