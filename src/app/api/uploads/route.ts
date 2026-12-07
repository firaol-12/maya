import { NextResponse } from "next/server";
import { handleUpload } from "@vercel/blob/client";
import type { HandleUploadBody } from "@vercel/blob/client";
import { getSessionUser } from "@/lib/session";
import { UPLOAD_RULES, parseUploadPathname } from "@/lib/upload-rules";

/** Upload tokens are short-lived: long enough for a 10 MB file on a slow connection. */
const TOKEN_TTL_MS = 10 * 60 * 1000;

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
    const message = error instanceof Error ? error.message : "Upload refused.";
    console.error("[Maya] Upload token refused:", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
