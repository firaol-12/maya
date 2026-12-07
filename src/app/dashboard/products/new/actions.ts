"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { deleteUnusedUploads, verifyUpload } from "@/lib/blob-storage";
import { slugify, validateProductFields } from "@/lib/product-form";
import type { FieldErrors } from "@/lib/product-form";
import type { ProductFormState } from "@/types/product-form";

const text = (form: FormData, key: string): string => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await db.product.findUnique({ where: { slug: base }, select: { id: true } });
  return taken ? `${base}-${randomBytes(3).toString("hex")}` : base;
}

/**
 * Creates a product owned by the signed-in seller. The photo and optional 3D model were uploaded to
 * Vercel Blob by the browser; this action receives their URLs and checks them again before saving.
 * If the product is not saved, the uploaded files are deleted so storage doesn't fill up.
 */
export async function createProduct(_prev: ProductFormState, form: FormData): Promise<ProductFormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller") {
    return { status: "error", message: "Only sellers can add products. Sign in with a seller account." };
  }

  const imageUrl = text(form, "imageUrl");
  const modelUrl = text(form, "modelUrl") || null;
  const uploads = modelUrl ? [imageUrl, modelUrl] : [imageUrl];
  const fail = async (state: ProductFormState): Promise<ProductFormState> => {
    await deleteUnusedUploads(uploads, user.id).catch((error: unknown) => {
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
    } else {
      const image = await verifyUpload(imageUrl, "image", user.id);
      if (!image.ok) fieldErrors.image = image.error;
    }
    if (modelUrl) {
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

  let slug: string;
  try {
    slug = await uniqueSlug(data.name);
    await db.product.create({
      data: { ...data, slug, imageUrl, modelUrl, sellerId: user.id },
    });
  } catch (error: unknown) {
    console.error("[Maya] Could not create product:", error);
    return fail({ status: "error", message: "The product could not be saved. Please try again." });
  }

  updateTag("products");
  redirect(`/dashboard/products?created=${encodeURIComponent(slug)}`);
}
