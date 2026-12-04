import type { UploadExtension } from "@/lib/storage";

/** Detects the real file type from its first bytes. File names and browser MIME types can be faked. */
export function detectImageType(head: Uint8Array): Extract<UploadExtension, "png" | "jpg" | "webp"> | null {
  const b = head;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // RIFF
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 // WEBP
  ) {
    return "webp";
  }
  return null;
}

/** True for binary glTF 2.0 (`.glb`): magic "glTF" followed by version 2. */
export function isGlb(head: Uint8Array): boolean {
  return (
    head.length >= 12 &&
    head[0] === 0x67 && head[1] === 0x6c && head[2] === 0x54 && head[3] === 0x46 &&
    head[4] === 2 && head[5] === 0 && head[6] === 0 && head[7] === 0
  );
}
