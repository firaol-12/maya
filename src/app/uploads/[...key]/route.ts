import { readUpload } from "@/lib/storage";

/** Serves seller uploads saved by `src/lib/storage.ts`. Files have random names and never change. */
export async function GET(_request: Request, ctx: RouteContext<"/uploads/[...key]">): Promise<Response> {
  const { key } = await ctx.params;
  const file = await readUpload(key.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
