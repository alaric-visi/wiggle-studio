import type { RGB } from "../types";
import { writeLzw } from "./lzw";

const PALETTE_SIZE = 256;

/** Pack a colour into 15 bits (5 each for r, g and b). */
function pack(data: Uint8ClampedArray, i: number): number {
  return ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
}

/** The most common colours across all pages, so every page shares one palette. */
function buildPalette(pages: Uint8ClampedArray[]): RGB[] {
  const buckets = new Map<number, { r: number; g: number; b: number; count: number }>();
  for (const data of pages) {
    for (let i = 0; i < data.length; i += 4) {
      const key = pack(data, i);
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { r: 0, g: 0, b: 0, count: 0 };
        buckets.set(key, bucket);
      }
      bucket.r += data[i];
      bucket.g += data[i + 1];
      bucket.b += data[i + 2];
      bucket.count++;
    }
  }
  return [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, PALETTE_SIZE)
    .map(({ r, g, b, count }): RGB => [Math.round(r / count), Math.round(g / count), Math.round(b / count)]);
}

/** Finds the closest palette entry for a packed colour, remembering answers. */
function nearestIn(palette: RGB[]): (key: number) => number {
  const cache = new Int16Array(1 << 15).fill(-1);
  return (key) => {
    if (cache[key] >= 0) return cache[key];
    const r = ((key >> 10) & 31) * 8 + 4;
    const g = ((key >> 5) & 31) * 8 + 4;
    const b = (key & 31) * 8 + 4;
    let best = 0;
    let bestDistance = Infinity;
    palette.forEach((p, i) => {
      const distance = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    cache[key] = best;
    return best;
  };
}

/**
 * Encode RGBA pages as a looping animated GIF.
 * @param delay time per page, in hundredths of a second
 */
export function encodeGif(
  pages: Uint8ClampedArray[],
  width: number,
  height: number,
  delay: number,
): Uint8Array<ArrayBuffer> {
  const palette = buildPalette(pages);
  const nearest = nearestIn(palette);

  const out: number[] = [];
  const byte = (...values: number[]): void => {
    for (const v of values) out.push(v & 255);
  };
  const word = (v: number): void => byte(v, v >> 8);
  const text = (s: string): void => {
    for (const ch of s) byte(ch.charCodeAt(0));
  };

  // Header and global palette
  text("GIF89a");
  word(width);
  word(height);
  byte(0xf7, 0, 0);
  for (let i = 0; i < PALETTE_SIZE; i++) byte(...(palette[i] ?? [0, 0, 0]));

  // Loop forever
  byte(0x21, 0xff, 11);
  text("NETSCAPE2.0");
  byte(3, 1);
  word(0);
  byte(0);

  for (const data of pages) {
    // Graphic control: how long to show this page
    byte(0x21, 0xf9, 4, 0);
    word(delay);
    byte(0, 0);

    // Image descriptor: the full page
    byte(0x2c);
    word(0);
    word(0);
    word(width);
    word(height);
    byte(0);

    const indexes = new Uint8Array(width * height);
    for (let j = 0; j < indexes.length; j++) indexes[j] = nearest(pack(data, j * 4));
    writeLzw(indexes, out);
  }

  byte(0x3b);
  return new Uint8Array(out);
}
