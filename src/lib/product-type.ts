import { PRODUCT_TYPES } from "@/constants";
import type { Product, ProductType } from "@/types/product";

/** Resolves a product's type, falling back to its category when `type` is missing or unknown. */
export function resolveProductType(product: Pick<Product, "category"> & { type?: string | null }): ProductType {
  const direct = PRODUCT_TYPES.find((t) => t.value === product.type);
  if (direct) return direct.value;
  const byCategory = PRODUCT_TYPES.find((t) => t.categories.some((c) => c.value === product.category));
  return byCategory ? byCategory.value : "glasses";
}
