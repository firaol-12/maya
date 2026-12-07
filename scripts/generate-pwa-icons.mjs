/**
 * Generates the PWA app icons: the white Maya mark on a coral red background.
 * Run with `npm run pwa:icons` after changing the logo or the color.
 * Output goes to `public/icons/`.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Coral red, the same value as `--brand-500` in the coral palette (src/app/globals.css). */
const CORAL = "#f23f3f";
const MARK = path.join("public", "brand", "maya_white_transparent.svg");
const OUT = path.join("public", "icons");

/**
 * `markRatio` is the mark's height as a share of the icon. Maskable icons keep the mark inside
 * the central 80% safe zone, because Android crops them to circles, squircles and so on.
 */
const ICONS = [
  { file: "icon-192.png", size: 192, markRatio: 0.62 },
  { file: "icon-512.png", size: 512, markRatio: 0.62 },
  { file: "maskable-192.png", size: 192, markRatio: 0.48 },
  { file: "maskable-512.png", size: 512, markRatio: 0.48 },
  { file: "apple-touch-icon.png", size: 180, markRatio: 0.58 },
  { file: "favicon-32.png", size: 32, markRatio: 0.72 },
  { file: "badge-96.png", size: 96, markRatio: 0.7, transparent: true },
];

/**
 * The traced logo SVG contains tiny stray specks around the mark. This keeps only the large shapes
 * (connected areas at least 0.5% the size of the biggest one) and crops to them.
 */
async function cleanMark() {
  const { data, info } = await sharp(MARK, { density: 300 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const solid = (i) => data[i * 4 + 3] > 40;
  const label = new Int32Array(width * height).fill(-1);
  const areas = [];
  const stack = [];

  for (let start = 0; start < width * height; start++) {
    if (label[start] !== -1 || !solid(start)) continue;
    const id = areas.length;
    let area = 0;
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop();
      area++;
      const x = p % width;
      const y = (p - x) / width;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (label[n] === -1 && solid(n)) {
          label[n] = id;
          stack.push(n);
        }
      }
    }
    areas.push(area);
  }

  const minArea = Math.max(...areas) * 0.005;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let p = 0; p < width * height; p++) {
    const keep = label[p] !== -1 && areas[label[p]] >= minArea;
    if (!keep) {
      // Fully clear specks and faint edge pixels that aren't part of a kept shape.
      data[p * 4 + 3] = 0;
      continue;
    }
    const x = p % width;
    const y = (p - x) / width;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }

  return sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png()
    .toBuffer();
}

let cleaned;
async function renderMark(boxSize) {
  cleaned ??= await cleanMark();
  // Fit inside a square box, so a wide or tall mark never touches the edges.
  return sharp(cleaned).resize({ width: boxSize, height: boxSize, fit: "inside" }).png().toBuffer();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  for (const icon of ICONS) {
    const mark = await renderMark(Math.round(icon.size * icon.markRatio));
    const background = icon.transparent ? { r: 0, g: 0, b: 0, alpha: 0 } : CORAL;
    await sharp({ create: { width: icon.size, height: icon.size, channels: 4, background } })
      .composite([{ input: mark, gravity: "center" }])
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUT, icon.file));
    console.log(`✓ ${path.join(OUT, icon.file)} (${icon.size}×${icon.size})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
