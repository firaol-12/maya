import { upload } from "@vercel/blob/client";
import { UPLOAD_RULES, buildUploadPathname, checkUpload, contentTypeFor, fileExtension, tooLargeMessage } from "@/lib/upload-rules";
import type { UploadKind } from "@/lib/upload-rules";

/** Browser-side upload to Vercel Blob. The server route only issues a token; the file never passes through it. */

export const UPLOAD_ROUTE = "/api/uploads";

export class UploadError extends Error {}

/** Turns Vercel Blob errors into messages a seller can act on. */
function toMessage(kind: UploadKind, error: unknown): string {
  const text = error instanceof Error ? error.message : "";
  if (text.includes("File is too large")) return tooLargeMessage(kind);
  if (text.includes("Content type mismatch")) return UPLOAD_RULES[kind].typeError;
  if (text.includes("retrieve the client token")) {
    return `The ${UPLOAD_RULES[kind].noun} upload was refused. Make sure you are signed in as a seller, then try again.`;
  }
  return `The ${UPLOAD_RULES[kind].noun} could not be uploaded. Check your connection and try again.`;
}

/**
 * Checks the file against the upload rules, then uploads it with the content type taken from its
 * extension (browsers often report an empty or generic type for .glb). Returns the public URL.
 */
export async function uploadFile(
  kind: UploadKind,
  file: File,
  sellerId: string,
  onProgress?: (percentage: number) => void,
): Promise<string> {
  const problem = checkUpload(kind, file);
  if (problem) throw new UploadError(problem);
  const ext = fileExtension(file.name);
  const contentType = contentTypeFor(kind, ext);
  if (!contentType) throw new UploadError(UPLOAD_RULES[kind].typeError);

  try {
    const blob = await upload(buildUploadPathname(sellerId, kind, ext), file, {
      access: "public",
      contentType,
      handleUploadUrl: UPLOAD_ROUTE,
      multipart: file.size > 5 * 1024 * 1024,
      onUploadProgress: onProgress ? ({ percentage }) => onProgress(percentage) : undefined,
    });
    return blob.url;
  } catch (error: unknown) {
    console.error(`[Maya] ${kind} upload failed:`, error);
    throw new UploadError(toMessage(kind, error));
  }
}
