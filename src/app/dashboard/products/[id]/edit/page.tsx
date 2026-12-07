import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/session";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ProductForm } from "@/components/dashboard/ProductForm";
import type { EditableProduct } from "@/types/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireSeller();
  const { id } = await params;

  // Only the seller who owns the product can open it; anyone else gets a 404.
  const row = await db.product.findFirst({
    where: { id, sellerId: user.id },
    select: { id: true, name: true, description: true, price: true, stock: true, type: true, category: true, imageUrl: true, modelUrl: true },
  });
  if (!row) notFound();

  const product: EditableProduct = {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price.toFixed(2),
    stock: String(row.stock),
    type: row.type,
    category: row.category,
    imageUrl: row.imageUrl,
    modelUrl: row.modelUrl,
  };

  return (
    <>
      <PageHeader title="Edit product" description={`Update ${row.name}. Changes go live in the shop as soon as you save.`} />
      <ProductForm sellerId={user.id} product={product} />
    </>
  );
}
