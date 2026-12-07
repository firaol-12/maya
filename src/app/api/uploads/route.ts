import { NextResponse } from "next/server";
import { handleUpload } from "@vercel/blob/client";
import type { HandleUploadBody } from "@vercel/blob/client";
import { getSessionUser } from "@/lib/session";
import { UPLOAD_RULES, parseUploadPathname } from "@/lib/upload-rules";

/** Upload tokens are short-lived: long enough for a 10 MB file on a slow connection. */
const TOKEN_TTL_MS = 10 * 60 * 1000;

export type UploadStatus = "ready" | "not_signed_in" | "not_seller" | "storage_not_configured";

/**
 * Tells the form why uploads can't start, so it can show the real cause instead of a generic error.
 * Returns only a status word, never the token or any other secret.
 */
export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();
  let status: UploadStatus = "ready";
  if (!user) status = "not_signed_in";
  else if (user.role !== "seller") status = "not_seller";
  // `handleUpload` reads exactly this variable. Vercel adds it when a Blob store is connected without a custom prefix.
  else if (!process.env.BLOB_READ_WRITE_TOKEN) status = "storage_not_configured";
  return NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * Issues Vercel Blob client tokens so sellers upload photos and models straight from the browser.
 * The token itself enforces the size limit and content type, so a modified browser cannot bypass them.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getSessionUser();
        if (!user || user.role !== "seller") throw new Error("Only signed-in sellers can upload files.");

        const info = parseUploadPathname(pathname);
        if (!info || info.sellerId !== user.id) throw new Error("Invalid upload path.");

        return {
          // One exact type per token, taken from the file extension (not from the browser's reported type).
          allowedContentTypes: [info.contentType],
          maximumSizeInBytes: UPLOAD_RULES[info.kind].maxBytes,
          addRandomSuffix: false,
          allowOverwrite: false,
          validUntil: Date.now() + TOKEN_TTL_MS,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error: unknown) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.error("[Maya] Upload token refused: BLOB_READ_WRITE_TOKEN is not set. Connect the Blob store or add it to .env.local.");
    }
    const message = error instanceof Error ? error.message : "Upload refused.";
    console.error("[Maya] Upload token refused:", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
