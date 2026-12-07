"use server";
import { deleteOrphanUploads, deleteUnusedUploads } from "@/lib/blob-storage";
import { getSessionUser } from "@/lib/session";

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
