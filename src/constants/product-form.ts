/** Limits for the seller "Add product" form. Shared by the form (hints) and the server action (enforcement). */
export const PRODUCT_FORM_LIMITS = {
  name: { min: 2, max: 80 },
  description: { min: 10, max: 1000 },
  price: { min: 0.5, max: 100_000 },
  stock: { min: 0, max: 100_000 },
} as const;

/** Catalog photo: the first thing shoppers see on the product card. SVG is not accepted (it can carry scripts). */
export const IMAGE_UPLOAD = {
  maxBytes: 5 * 1024 * 1024,
  accept: "image/png,image/jpeg,image/webp",
  label: "PNG, JPG or WebP, up to 5 MB",
} as const;

/** 3D model used by the 3D viewer and the virtual try-on. */
export const MODEL_UPLOAD = {
  maxBytes: 20 * 1024 * 1024,
  accept: ".glb,model/gltf-binary",
  label: ".glb file, up to 20 MB",
} as const;
