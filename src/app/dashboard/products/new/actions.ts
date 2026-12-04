"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";
import { detectImageType, isGlb } from "@/lib/file-signature";
import { checkImageSize, checkModelSize, slugify, validateProductFields } from "@/lib/product-form";
import type { FieldErrors } from "@/lib/product-form";
import type { ProductFormState } from "@/types/product-form";

const text = (form: FormData, key: string): string => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

const file = (form: FormData, key: string): File | null => {
  const v = form.get(key);
  return v instanceof File && v.size > 0 ? v : null;
};

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await db.product.findUnique({ where: { slug: base }, select: { id: true } });
  return taken ? `${base}-${randomBytes(3).toString("hex")}` : base;
}

/** Creates a product owned by the signed-in seller, with its catalog photo and optional .glb model. */
export async function createProduct(_prev: ProductFormState, form: FormData): Promise<ProductFormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "seller") {
    return { status: "error", message: "Only sellers can add products. Sign in with a seller account." };
  }

  const { data, errors } = validateProductFields({
    name: text(form, "name"),
    description: text(form, "description"),
    price: text(form, "price"),
    stock: text(form, "stock"),
    type: text(form, "type"),
    category: text(form, "category"),
  });
  const fieldErrors: FieldErrors = { ...errors };

  const image = file(form, "image");
  const imageBytes = image ? new Uint8Array(await image.arrayBuffer()) : null;
  const imageType = imageBytes ? detectImageType(imageBytes) : null;
  const imageSizeError = checkImageSize(image?.size ?? 0);
  if (imageSizeError) fieldErrors.image = imageSizeError;
  else if (!imageType) fieldErrors.image = "The photo must be a PNG, JPG or WebP image.";

  const model = file(form, "model");
  const modelBytes = model ? new Uint8Array(await model.arrayBuffer()) : null;
  if (model && modelBytes) {
    const modelSizeError = checkModelSize(model.size);
    if (modelSizeError) fieldErrors.model = modelSizeError;
    else if (!isGlb(modelBytes)) fieldErrors.model = "The 3D model must be a binary glTF 2.0 (.glb) file.";
  }

  if (!data || !imageBytes || !imageType || Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors };
  }

  let slug: string;
  try {
    const imageUrl = await saveUpload("images", imageType, imageBytes);
    const modelUrl = modelBytes ? await saveUpload("models", "glb", modelBytes) : null;
    slug = await uniqueSlug(data.name);
    await db.product.create({
      data: { ...data, slug, imageUrl, modelUrl, sellerId: user.id },
    });
  } catch (error: unknown) {
    console.error("[Maya] Could not create product:", error);
    return { status: "error", message: "The product could not be saved. Please try again." };
  }

  updateTag("products");
  redirect(`/dashboard/products?created=${encodeURIComponent(slug)}`);
}
