import { BlobNotFoundError, del, head, list } from "@vercel/blob";
import { ORPHAN_UPLOAD_MIN_AGE_MS } from "@/constants/product-form";
import { db } from "@/lib/db";
import { detectImageType, isGlb } from "@/lib/file-signature";
import { UPLOAD_RULES, parseUploadPathname, sellerUploadPrefix, tooLargeMessage } from "@/lib/upload-rules";
import type { UploadKind } from "@/lib/upload-rules";

/**
 * Vercel Blob storage for seller uploads (product photos and 3D models). Server only.
 * Files are uploaded straight from the browser (see `src/app/api/uploads/route.ts`); this module
 * checks finished uploads and deletes the ones that are no longer needed.
 * Reads `BLOB_READ_WRITE_TOKEN` from the environment.
 */

/** Public Vercel Blob URLs look like `https://<store-id>.public.blob.vercel-storage.com/<pathname>`. */
const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

/** Pathname of a Maya upload URL owned by `sellerId`, or null for any other URL. */
function ownedPathname(url: string, sellerId: string, kind?: UploadKind): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(BLOB_HOST_SUFFIX) || parsed.search) return null;
  const pathname = decodeURIComponent(parsed.pathname.slice(1));
  const info = parseUploadPathname(pathname);
  if (!info || info.sellerId !== sellerId || (kind && info.kind !== kind)) return null;
  return pathname;
}

async function readHead(url: string, bytes: number): Promise<Uint8Array> {
  const res = await fetch(url, { headers: { Range: `bytes=0-${bytes - 1}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`Blob fetch failed with ${res.status}`);
  return new Uint8Array(await res.arrayBuffer()).slice(0, bytes);
}

function matchesSignature(kind: UploadKind, ext: string, bytes: Uint8Array): boolean {
  if (kind === "image") {
    const detected = detectImageType(bytes);
    return detected === (ext === "jpeg" ? "jpg" : ext);
  }
  if (ext === "glb") return isGlb(bytes);
  // .gltf is JSON: the first character after whitespace or a UTF-8 BOM must open an object.
  const first = bytes.find((b) => b !== 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d && b !== 0xef && b !== 0xbb && b !== 0xbf);
  return first === 0x7b;
}

export type VerifyResult = { ok: true } | { ok: false; error: string };

/**
 * Final server check of a finished upload before it is linked to a product: the URL must point to this
 * seller's folder in Maya's store, and the stored size, content type and first bytes must match the rules.
 */
export async function verifyUpload(url: string, kind: UploadKind, sellerId: string): Promise<VerifyResult> {
  const rules = UPLOAD_RULES[kind];
  const pathname = ownedPathname(url, sellerId, kind);
  const info = pathname ? parseUploadPathname(pathname) : null;
  if (!pathname || !info) return { ok: false, error: `The ${rules.noun} upload is not valid. Upload the file again.` };

  try {
    const meta = await head(url);
    if (meta.size > rules.maxBytes) return { ok: false, error: tooLargeMessage(kind, meta.size) };
    if (meta.contentType !== info.contentType) return { ok: false, error: rules.typeError };
    if (!matchesSignature(kind, info.ext, await readHead(url, 16))) return { ok: false, error: rules.typeError };
    return { ok: true };
  } catch (error: unknown) {
    if (error instanceof BlobNotFoundError) {
      return { ok: false, error: `The ${rules.noun} upload was not found. Upload the file again.` };
    }
    throw error;
  }
}

/**
 * Deletes uploads owned by `sellerId` that no product uses. URLs that belong to someone else,
 * point outside Maya's store or are still linked to a product are skipped. Returns how many were deleted.
 */
export async function deleteUnusedUploads(urls: readonly string[], sellerId: string): Promise<number> {
  const owned = [...new Set(urls)].filter((url) => ownedPathname(url, sellerId) !== null);
  if (owned.length === 0) return 0;
  const inUse = await db.product.findMany({
    where: { OR: [{ imageUrl: { in: owned } }, { modelUrl: { in: owned } }] },
    select: { imageUrl: true, modelUrl: true },
  });
  const used = new Set(inUse.flatMap((p) => [p.imageUrl, p.modelUrl]));
  const unused = owned.filter((url) => !used.has(url));
  if (unused.length > 0) await del(unused);
  return unused.length;
}

/**
 * Removes every file in the seller's folder that no product uses and that is older than
 * `ORPHAN_UPLOAD_MIN_AGE_MS`, so uploads still in progress in another tab are left alone.
 */
export async function deleteOrphanUploads(sellerId: string): Promise<number> {
  const cutoff = Date.now() - ORPHAN_UPLOAD_MIN_AGE_MS;
  const candidates: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: sellerUploadPrefix(sellerId), cursor, limit: 1000 });
    for (const blob of page.blobs) {
      if (blob.uploadedAt.getTime() < cutoff) candidates.push(blob.url);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  let deleted = 0;
  // `deleteUnusedUploads` re-checks ownership and product links; batches keep each query and delete small.
  for (let i = 0; i < candidates.length; i += 100) {
    deleted += await deleteUnusedUploads(candidates.slice(i, i + 100), sellerId);
  }
  return deleted;
}
