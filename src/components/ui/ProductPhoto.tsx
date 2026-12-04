import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface ProductPhotoProps {
  src: string;
  alt: string;
  /** `next/image` sizes hint, so large uploads are served at the size they are shown. */
  sizes: string;
  /** Padding between the frame and the photo. Equal on all four sides. */
  padding?: "card" | "thumb";
  /** For local previews (`blob:` URLs) that the image optimizer cannot fetch. */
  unoptimized?: boolean;
  className?: string;
}

/**
 * Product photo inside an evenly padded frame. The photo always fills the same square area:
 * small photos are zoomed and other shapes are cropped (object-cover), so every card looks the same.
 * Place it inside a positioned, sized parent (for example `relative aspect-square`).
 */
export function ProductPhoto({
  src,
  alt,
  sizes,
  padding = "card",
  unoptimized,
  className,
}: ProductPhotoProps): React.JSX.Element {
  return (
    <div className={cn("absolute inset-0", padding === "card" ? "p-4" : "p-2", className)}>
      <div className={cn("relative h-full w-full overflow-hidden", padding === "card" ? "rounded-xl" : "rounded-lg")}>
        <Image src={src} alt={alt} fill sizes={sizes} unoptimized={unoptimized} className="object-cover" />
      </div>
    </div>
  );
}
