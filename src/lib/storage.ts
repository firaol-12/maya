import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * File storage for seller uploads (product photos and 3D models). Server only.
 *
 * This implementation writes to the local disk under `storage/uploads/` and serves files
 * from `/uploads/...` (see `src/app/uploads/[...key]/route.ts`). It works for local dev and demos.
 * Serverless hosts such as Vercel have no persistent disk: swap these functions for
 * Vercel Blob or an S3-compatible bucket before deploying.
 */

export type UploadKind = "images" | "models";

export type UploadExtension = "png" | "jpg" | "webp" | "glb";

const ROOT = path.join(process.cwd(), "storage", "uploads");

/** `images/<uuid>.png` style keys. Anything else is rejected, which also blocks path traversal. */
const KEY_PATTERN = /^(images|models)\/[0-9a-f-]{36}\.(png|jpg|webp|glb)$/;

export const UPLOAD_URL_PREFIX = "/uploads/";

export const CONTENT_TYPES: Record<UploadExtension, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  glb: "model/gltf-binary",
};

/** Saves the bytes under a random name and returns the public URL. */
export async function saveUpload(kind: UploadKind, ext: UploadExtension, bytes: Uint8Array): Promise<string> {
  const key = `${kind}/${randomUUID()}.${ext}`;
  await mkdir(path.join(ROOT, kind), { recursive: true });
  await writeFile(path.join(ROOT, key), bytes);
  return `${UPLOAD_URL_PREFIX}${key}`;
}

export interface StoredFile {
  bytes: Buffer;
  contentType: string;
}

/** Reads a stored file by key, or returns null when the key is invalid or missing. */
export async function readUpload(key: string): Promise<StoredFile | null> {
  if (!KEY_PATTERN.test(key)) return null;
  const ext = key.slice(key.lastIndexOf(".") + 1) as UploadExtension;
  try {
    const bytes = await readFile(path.join(ROOT, key));
    return { bytes, contentType: CONTENT_TYPES[ext] };
  } catch {
    return null;
  }
}
