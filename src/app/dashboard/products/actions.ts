"use server";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { deleteOrphanUploads, deleteUnusedUploads, verifyUpload } from "@/lib/blob-storage";
import { validateProductFields } from "@/lib/product-form";
import type { FieldErrors } from "@/lib/product-form";
import { getSessionUser } from "@/lib/session";
import type { ProductFormState } from "@/types/product-form";

const text = (form: FormData, key: string): string => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

/** Deletes files the seller uploaded but no product uses (for example after a failed upload). */
export async function discardUploads(urls: unknown): Promise<void> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller" || !Array.isArray(urls)) return;
  const list = urls.filter((u): u is string => typeof u === "string").slice(0, 10);
  try {
    await deleteUnusedUploads(list, user.id);
  } catch (error: unknown) {
    console.error("[Maya] Could not discard uploads:", error);
  }
}

export type CleanupResult = { ok: true; deleted: number } | { ok: false; error: string };

/** Removes the seller's uploaded files that are not linked to any product. */
export async function cleanUpUnusedUploads(): Promise<CleanupResult> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller") return { ok: false, error: "Only sellers can manage uploads." };
  try {
    return { ok: true, deleted: await deleteOrphanUploads(user.id) };
  } catch (error: unknown) {
    console.error("[Maya] Upload cleanup failed:", error);
    return { ok: false, error: "Unused files could not be removed. Please try again." };
  }
}

/**
 * Updates a product owned by the signed-in seller. Unchanged photo and model URLs are kept as they are;
 * new ones were uploaded by the browser and are checked again here. Files that were replaced or removed
 * are deleted from Blob storage after the save, and new files are deleted if the save fails.
 */
export async function updateProduct(_prev: ProductFormState, form: FormData): Promise<ProductFormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller") {
    return { status: "error", message: "Only sellers can edit products. Sign in with a seller account." };
  }

  const productId = text(form, "productId");
  // Scoped by seller: another seller's product id behaves exactly like a missing product.
  const current = productId
    ? await db.product.findFirst({
        where: { id: productId, sellerId: user.id },
        select: { id: true, slug: true, imageUrl: true, modelUrl: true },
      })
    : null;
  if (!current) return { status: "error", message: "This product was not found in your catalog." };

  const imageUrl = text(form, "imageUrl");
  const modelUrl = text(form, "modelUrl") || null;
  const newUploads = [imageUrl !== current.imageUrl ? imageUrl : "", modelUrl !== current.modelUrl ? (modelUrl ?? "") : ""].filter(
    Boolean,
  );
  const fail = async (state: ProductFormState): Promise<ProductFormState> => {
    await deleteUnusedUploads(newUploads, user.id).catch((error: unknown) => {
      console.error("[Maya] Could not delete rejected uploads:", error);
    });
    return state;
  };

  const { data, errors } = validateProductFields({
    name: text(form, "name"),
    description: text(form, "description"),
    price: text(form, "price"),
    stock: text(form, "stock"),
    type: text(form, "type"),
    category: text(form, "category"),
  });
  const fieldErrors: FieldErrors = { ...errors };

  try {
    if (!imageUrl) {
      fieldErrors.image = "Add a product photo.";
    } else if (imageUrl !== current.imageUrl) {
      const image = await verifyUpload(imageUrl, "image", user.id);
      if (!image.ok) fieldErrors.image = image.error;
    }
    if (modelUrl && modelUrl !== current.modelUrl) {
      const model = await verifyUpload(modelUrl, "model", user.id);
      if (!model.ok) fieldErrors.model = model.error;
    }
  } catch (error: unknown) {
    console.error("[Maya] Could not check uploads:", error);
    return fail({ status: "error", message: "Your files could not be checked. Please try again." });
  }

  if (!data || Object.keys(fieldErrors).length > 0) {
    return fail({ status: "error", message: "Please fix the highlighted fields.", fieldErrors });
  }

  try {
    // The slug stays the same, so links and ads that point to this product keep working.
    await db.product.update({
      where: { id: current.id },
      data: { ...data, imageUrl, modelUrl },
    });
  } catch (error: unknown) {
    console.error("[Maya] Could not update product:", error);
    return fail({ status: "error", message: "Your changes could not be saved. Please try again." });
  }

  // Remove the files this edit replaced. Only this seller's Blob files that no product uses are deleted.
  const replaced = [current.imageUrl !== imageUrl ? current.imageUrl : "", current.modelUrl !== modelUrl ? (current.modelUrl ?? "") : ""].filter(
    Boolean,
  );
  await deleteUnusedUploads(replaced, user.id).catch((error: unknown) => {
    console.error("[Maya] Could not delete replaced files:", error);
  });

  updateTag("products");
  redirect(`/dashboard/products?updated=${encodeURIComponent(current.slug)}`);
}

export type DeleteProductResult = { ok: true } | { ok: false; error: string };

/**
 * Deletes a product owned by the signed-in seller, then its photo and 3D model from Blob storage.
 * Products that appear in orders are kept, because order history must stay complete.
 */
export async function deleteProduct(productId: unknown): Promise<DeleteProductResult> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller") return { ok: false, error: "Only sellers can delete products." };
  if (typeof productId !== "string" || productId.length > 64) return { ok: false, error: "This product was not found." };

  const product = await db.product.findFirst({
    where: { id: productId, sellerId: user.id },
    select: { id: true, imageUrl: true, modelUrl: true, _count: { select: { orderItems: true } } },
  });
  if (!product) return { ok: false, error: "This product was not found in your catalog." };

  if (product._count.orderItems > 0) {
    return {
      ok: false,
      error: "This product is part of past orders, so it can't be deleted. Set its stock to 0 to stop selling it.",
    };
  }

  try {
    // Try-on and view events are removed with the product (cascade in the schema).
    await db.product.delete({ where: { id: product.id } });
  } catch (error: unknown) {
    console.error("[Maya] Could not delete product:", error);
    return { ok: false, error: "The product could not be deleted. Please try again." };
  }

  const files = [product.imageUrl, product.modelUrl ?? ""].filter(Boolean);
  await deleteUnusedUploads(files, user.id).catch((error: unknown) => {
    // The product is gone; leftover files can still be removed with "Remove unused files".
    console.error("[Maya] Could not delete product files:", error);
  });

  updateTag("products");
  return { ok: true };
}
