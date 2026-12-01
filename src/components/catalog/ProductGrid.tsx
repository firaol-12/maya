"use client";
import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Product } from "@/types/product";
import { PRODUCT_TYPES } from "@/constants";
import { resolveProductType } from "@/lib/product-type";
import { CategoryFilter } from "./CategoryFilter";
import { ProductCard } from "./ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The URL is the source of truth, so collection tiles can deep-link here.
  const typeParam = searchParams.get("type") ?? "all";
  const activeType = PRODUCT_TYPES.find((t) => t.value === typeParam);
  const type = activeType ? activeType.value : "all";
  const categoryParam = searchParams.get("category") ?? "all";
  const category = activeType?.categories.some((c) => c.value === categoryParam) ? categoryParam : "all";

  function update(nextType: string, nextCategory: string): void {
    const params = new URLSearchParams();
    if (nextType !== "all") params.set("type", nextType);
    if (nextCategory !== "all") params.set("category", nextCategory);
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}#shop`, { scroll: false });
  }

  const filtered = products.filter(
    (p) => (type === "all" || resolveProductType(p) === type) && (category === "all" || p.category === category),
  );

  return (
    <section
      id="shop"
      className="px-4 sm:px-6 lg:px-8 py-10 max-w-7xl mx-auto w-full"
      aria-label="Product catalog"
    >
      <SectionHeading title="Category" />
      <div className="mb-8">
        <CategoryFilter
          type={type}
          category={category}
          onTypeChange={(value) => update(value, "all")}
          onCategoryChange={(value) => update(type, value)}
        />
      </div>
      {filtered.length === 0 ? (
        <div className="py-20 text-center text-neutral-400 dark:text-neutral-500">
          <p className="text-lg font-medium">No products in this category yet.</p>
          <button
            onClick={() => update("all", "all")}
            className="mt-3 text-brand-500 dark:text-brand-300 underline underline-offset-2 text-sm"
          >
            View all products
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5" role="list">
          {filtered.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
