import type { Product, ProductCategory } from "@/types/product";
import { cacheLife, cacheTag } from "next/cache";
import { resolveProductType } from "@/lib/product-type";
import { db } from "@/lib/db";
import { MOCK_PRODUCTS } from "./mock-data";

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: { toNumber(): number };
  type: string;
  category: string;
  imageUrl: string;
  modelUrl: string | null;
  createdAt: Date;
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: row.price.toNumber(),
    type: resolveProductType({ type: row.type, category: row.category as ProductCategory }),
    category: row.category as ProductCategory,
    image_url: row.imageUrl,
    model_url: row.modelUrl,
    created_at: row.createdAt.toISOString(),
  };
}

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  try {
    const rows = await db.product.findMany({ orderBy: { createdAt: "desc" } });
    return rows.length > 0 ? rows.map(toProduct) : MOCK_PRODUCTS;
  } catch (error) {
    console.warn("[Maya] Database query failed, using mock data:", error);
    return MOCK_PRODUCTS;
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  try {
    const row = await db.product.findUnique({ where: { slug } });
    if (row) return toProduct(row);
  } catch (error) {
    console.warn("[Maya] Database query failed, using mock data:", error);
  }
  return MOCK_PRODUCTS.find((p) => p.slug === slug) ?? null;
}
