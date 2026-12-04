import { PRODUCT_TYPES } from "@/constants";
import { IMAGE_UPLOAD, MODEL_UPLOAD, PRODUCT_FORM_LIMITS as L } from "@/constants/product-form";
import type { ProductCategory, ProductType } from "@/types/product";
import type { ProductFormField } from "@/types/product-form";

export interface ProductFieldsInput {
  name: string;
  description: string;
  price: string;
  stock: string;
  type: string;
  category: string;
}

export interface ValidProductFields {
  name: string;
  description: string;
  price: number;
  stock: number;
  type: ProductType;
  category: ProductCategory;
}

export type FieldErrors = Partial<Record<ProductFormField, string>>;

/** Shared by the form (instant feedback) and the server action (the real check). */
export function validateProductFields(input: ProductFieldsInput): { data: ValidProductFields | null; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = input.name.trim();
  const description = input.description.trim();

  if (name.length < L.name.min || name.length > L.name.max) {
    errors.name = `Use ${L.name.min}–${L.name.max} characters.`;
  }
  if (description.length < L.description.min || description.length > L.description.max) {
    errors.description = `Use ${L.description.min}–${L.description.max} characters.`;
  }

  const priceText = input.price.trim();
  const price = Number(priceText);
  if (!/^\d+(\.\d{1,2})?$/.test(priceText)) {
    errors.price = "Enter a price like 49 or 49.99.";
  } else if (price < L.price.min || price > L.price.max) {
    errors.price = `Enter a price between $${L.price.min.toFixed(2)} and $${L.price.max.toLocaleString("en-US")}.`;
  }

  const stock = Number(input.stock);
  if (!input.stock.trim() || !Number.isInteger(stock) || stock < L.stock.min || stock > L.stock.max) {
    errors.stock = `Enter a whole number from ${L.stock.min} to ${L.stock.max.toLocaleString("en-US")}.`;
  }

  const type = PRODUCT_TYPES.find((t) => t.value === input.type);
  if (!type) errors.type = "Choose what kind of product this is.";
  const category = type?.categories.find((c) => c.value === input.category);
  if (type && !category) errors.category = `Choose a ${type.label.toLowerCase()} style.`;

  if (Object.keys(errors).length > 0 || !type || !category) return { data: null, errors };
  return {
    data: { name, description, price: Math.round(price * 100) / 100, stock, type: type.value, category: category.value },
    errors,
  };
}

/** Size checks only; the file type is checked from its bytes (see `file-signature.ts`). */
export function checkImageSize(size: number): string | null {
  if (size === 0) return "Add a product photo.";
  return size > IMAGE_UPLOAD.maxBytes ? "The photo is larger than 5 MB." : null;
}

export function checkModelSize(size: number): string | null {
  return size > MODEL_UPLOAD.maxBytes ? "The 3D model is larger than 20 MB." : null;
}

/** "Luna Hoops!" -> "luna-hoops" */
export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "product"
  );
}
