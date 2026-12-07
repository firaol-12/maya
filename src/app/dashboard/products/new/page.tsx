import React from "react";
import type { Metadata } from "next";
import { requireSeller } from "@/lib/session";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ProductForm } from "@/components/dashboard/ProductForm";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage(): Promise<React.JSX.Element> {
  const user = await requireSeller();
  return (
    <>
      <PageHeader
        title="Add product"
        description="Add a new item to the shop with its photo and 3D model. Fields marked * are required."
      />
      <ProductForm sellerId={user.id} />
    </>
  );
}
