import { IMAGE_UPLOAD, MODEL_UPLOAD } from "@/constants/product-form";

/** Pure upload rules used in both the browser and the server. No server-only imports here. */

export type UploadKind = "image" | "model";

export const UPLOAD_RULES = { image: IMAGE_UPLOAD, model: MODEL_UPLOAD } as const;

/** Every blob Maya stores lives under the seller's own folder: `sellers/<sellerId>/<images|models>/<uuid>.<ext>`. */
const PATHNAME_PATTERN = /^sellers\/([A-Za-z0-9_-]{1,64})\/(images|models)\/[0-9a-f-]{36}\.([a-z0-9]{2,5})$/;

const FOLDER: Record<UploadKind, string> = { image: "images", model: "models" };

export function sellerUploadPrefix(sellerId: string): string {
  return `sellers/${sellerId}/`;
}

/** Lower-case extension without the dot, or "" when the name has none. */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** Content type a file of this kind and extension is stored with, or null when the extension is not allowed. */
export function contentTypeFor(kind: UploadKind, ext: string): string | null {
  const types: Record<string, string> = UPLOAD_RULES[kind].types;
  return Object.hasOwn(types, ext) ? types[ext] : null;
}

function formatMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
}

export function tooLargeMessage(kind: UploadKind, size?: number): string {
  const { noun, maxBytes } = UPLOAD_RULES[kind];
  const label = noun.charAt(0).toUpperCase() + noun.slice(1);
  return size
    ? `${label} is ${formatMb(size)}. The limit is ${formatMb(maxBytes)}.`
    : `${label} is larger than the ${formatMb(maxBytes)} limit.`;
}

interface FileInfo {
  name: string;
  size: number;
  /** MIME type reported by the browser. Often empty or `application/octet-stream` for 3D models. */
  type: string;
}

/**
 * Size and type check from the file's name, size and reported type. Images also get a byte-signature
 * check in the form and on the server; models are fully parsed in the browser before upload.
 */
export function checkUpload(kind: UploadKind, file: FileInfo): string | null {
  const rules = UPLOAD_RULES[kind];
  if (file.size === 0) return kind === "image" ? "Add a product photo." : "The 3D model file is empty.";
  if (!contentTypeFor(kind, fileExtension(file.name))) return rules.typeError;
  // Images always report a real type; a mismatch (for example a GIF renamed to .png) is rejected.
  if (kind === "image" && file.type && !Object.values(rules.types).some((t) => t === file.type)) return rules.typeError;
  if (file.size > rules.maxBytes) return tooLargeMessage(kind, file.size);
  return null;
}

export function buildUploadPathname(sellerId: string, kind: UploadKind, ext: string): string {
  return `${sellerUploadPrefix(sellerId)}${FOLDER[kind]}/${crypto.randomUUID()}.${ext}`;
}

export interface ParsedUploadPathname {
  sellerId: string;
  kind: UploadKind;
  ext: string;
  contentType: string;
}

/** Validates a blob pathname built by `buildUploadPathname`. Anything else returns null. */
export function parseUploadPathname(pathname: string): ParsedUploadPathname | null {
  const match = PATHNAME_PATTERN.exec(pathname);
  if (!match) return null;
  const [, sellerId, folder, ext] = match;
  const kind: UploadKind = folder === "images" ? "image" : "model";
  const contentType = contentTypeFor(kind, ext);
  return contentType ? { sellerId, kind, ext, contentType } : null;
}
