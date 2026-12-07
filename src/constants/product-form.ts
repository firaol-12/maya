/** Limits for the seller "Add product" form. Shared by the form (hints) and the server action (enforcement). */
export const PRODUCT_FORM_LIMITS = {
  name: { min: 2, max: 80 },
  description: { min: 10, max: 1000 },
  price: { min: 0.5, max: 100_000 },
  stock: { min: 0, max: 100_000 },
} as const;

/**
 * Upload rules, shared by the browser (checks before uploading) and the server
 * (Vercel Blob token limits and the final check before a product is saved).
 * `types` maps each allowed file extension to the content type the file is stored with.
 */
export const IMAGE_UPLOAD = {
  noun: "photo",
  maxBytes: 5 * 1024 * 1024,
  /** SVG is not accepted (it can carry scripts). */
  types: { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" },
  accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  label: "JPG, PNG or WebP, up to 5 MB",
  typeError: "The photo must be a JPG, PNG or WebP image.",
} as const;

/** 3D model used by the 3D viewer and the virtual try-on. */
export const MODEL_UPLOAD = {
  noun: "3D model",
  maxBytes: 10 * 1024 * 1024,
  types: { glb: "model/gltf-binary", gltf: "model/gltf+json" },
  /** Extensions only: browsers often report an empty or generic type for .glb and .gltf files. */
  accept: ".glb,.gltf",
  label: ".glb or .gltf file, up to 10 MB",
  typeError: "The 3D model must be a .glb or .gltf file.",
} as const;

/** Unused uploads (for example from an abandoned form) older than this can be removed by the cleanup. */
export const ORPHAN_UPLOAD_MIN_AGE_MS = 60 * 60 * 1000;
