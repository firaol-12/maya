"use client";
import React, { useState } from "react";

import { ProductPhoto } from "@/components/ui/ProductPhoto";
import Link from "next/link";
import { useCart } from "@/hooks/use-cart";
import type { Product } from "@/types/product";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductHoverPreview } from "@/components/catalog/ProductHoverPreview";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps): React.JSX.Element {
  const { addItem } = useCart();
  const [hovering, setHovering] = useState(false);

  return (
    <article className="group relative flex flex-col bg-card rounded-[1.25rem] border border-border hover:shadow-lg transition-all overflow-hidden">
      {/* Try-on badge */}
      <div className="absolute top-3 right-3 z-10">
        <Badge variant="secondary" className="bg-white text-brand-600 shadow-sm dark:bg-card dark:text-brand-300">Try On</Badge>
      </div>

      {/* Product image; a live 3D preview takes over while hovered (mouse only) */}
      <div
        className="relative aspect-square bg-brand-400 dark:bg-brand-700 overflow-hidden rounded-t-[1.25rem]"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => setHovering(false)}
      >
        <Link
          href={`/products/${product.slug}`}
          className="relative block h-full w-full"
          aria-label={`View ${product.name}`}
        >
          <ProductPhoto
            src={product.image_url}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
          />
        </Link>
        {hovering && <ProductHoverPreview product={product} />}
      </div>
      {/* Info */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 hover:text-brand-500 dark:hover:text-brand-300 transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </Link>

        <p className="text-brand-500 dark:text-brand-300 font-bold text-base">
          ${product.price.toFixed(2)}
        </p>

        <Button
          onClick={() => addItem(product)}
          className="mt-auto w-full"
          aria-label={`Add ${product.name} to cart`}
        >
          Add to Cart
        </Button>
      </div>
    </article>
  );
}
