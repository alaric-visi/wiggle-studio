import assert from "node:assert/strict";
import { test } from "node:test";
import { GifEncoder } from "../src/export/gif.ts";
import { ColorCounter, nearestIn, packColor } from "../src/export/palette.ts";

/** A small, independent GIF reader: enough to check what the encoder writes. */
function decode(gif: Uint8Array): { width: number; height: number; delays: number[]; frames: number[][] } {
  const word = (i: number): number => gif[i] | (gif[i + 1] << 8);
  assert.equal(String.fromCharCode(...gif.slice(0, 6)), "GIF89a");
  const width = word(6);
  const height = word(8);
  const palette = Array.from({ length: 256 }, (_, i) => (gif[13 + i * 3] << 16) | (gif[14 + i * 3] << 8) | gif[15 + i * 3]);
  const screen: number[] = new Array(width * height).fill(-1);
  const delays: number[] = [];
  const frames: number[][] = [];
  let clear = -1;
  let at = 13 + 768;
  const readBlocks = (): number[] => {
    const bytes: number[] = [];
    for (; gif[at]; at += gif[at] + 1) bytes.push(...gif.slice(at + 1, at + 1 + gif[at]));
    at++;
    return bytes;
  };
  while (gif[at] !== 0x3b) {
    if (gif[at] === 0x21) {
      if (gif[at + 1] === 0xf9) {
        delays.push(word(at + 4));
        clear = gif[at + 3] & 1 ? gif[at + 6] : -1;
      }
      at += 2;
      readBlocks();
      continue;
    }
    assert.equal(gif[at], 0x2c);
    at += 11; // image descriptor and minimum code size
    const indexes = unpack(readBlocks());
    assert.equal(indexes.length, width * height);
    indexes.forEach((index, i) => { if (index !== clear) screen[i] = palette[index]; });
    frames.push([...screen]);
  }
  assert.equal(at, gif.length - 1);
  return { width, height, delays, frames };
}

function unpack(bytes: number[]): number[] {
  const out: number[] = [];
  let table: number[][] = [];
  let size = 9;
  let bits = 0;
  let count = 0;
  let previous: number[] | null = null;
  const reset = (): void => {
    table = Array.from({ length: 258 }, (_, i) => (i < 256 ? [i] : []));
    size = 9;
    previous = null;
  };
  reset();
  for (const byte of bytes) {
    bits |= byte << count;
    count += 8;
    while (count >= size) {
      const code = bits & ((1 << size) - 1);
      bits >>>= size;
      count -= size;
      if (code === 256) { reset(); continue; }
      if (code === 257) return out;
      const run: number[] = table[code] ?? [...previous!, previous![0]];
      for (const index of run) out.push(index);
      if (previous && table.length < 4096) table.push([...previous, run[0]]);
      if (table.length === 1 << size && size < 12) size++;
      previous = run;
    }
  }
  throw new Error("No end code");
}

function encode(width: number, height: number, pages: Uint8ClampedArray[]): Uint8Array {
  const encoder = new GifEncoder(width, height, 17);
  pages.forEach((page) => encoder.countColors(page));
  pages.forEach((page) => encoder.addPage(page));
  return encoder.finish();
}

const flat = (count: number, rgb: number[]): Uint8ClampedArray =>
  Uint8ClampedArray.from({ length: count * 4 }, (_, i) => (i % 4 === 3 ? 255 : rgb[i % 4]));

test("flat colors survive exactly, page after page", () => {
  const pages = [flat(600, [255, 255, 255]), flat(600, [255, 91, 74]), flat(600, [255, 255, 255])];
  pages[2].set([29, 43, 90, 255], 40);
  const { width, height, delays, frames } = decode(encode(30, 20, pages));
  assert.deepEqual([width, height], [30, 20]);
  assert.deepEqual(delays, [17, 17, 17]);
  assert.equal(frames[0][5], 0xffffff);
  assert.equal(frames[1][5], 0xff5b4a);
  assert.equal(frames[2][5], 0xffffff);
});

test("a busy page fills and restarts the code table without losing its place", () => {
  const width = 160;
  const height = 120;
  let seed = 1;
  const page = Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i % 4 === 3 ? 255 : (seed = (seed * 48271) % 2147483647) & 255));
  const { frames } = decode(encode(width, height, [page]));
  let error = 0;
  frames[0].forEach((color, i) => { error += Math.abs((color >> 16) - page[i * 4]); });
  assert.ok(error / frames[0].length < 40, `average error ${error / frames[0].length}`);
});

test("the palette covers a gradient instead of only its most common colors", () => {
  const counter = new ColorCounter();
  counter.add(flat(100_000, [255, 255, 255]));
  const sweep = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) sweep.set([i, 0, 255 - i, 255], i * 4);
  counter.add(sweep);
  const palette = counter.palette(16);
  assert.equal(palette.length, 16);
  assert.ok(palette.some(({ color: [r, g, b] }) => r === 255 && g === 255 && b === 255));
  assert.ok(palette.filter(({ color: [, g] }) => g < 10).length >= 12);
});

test("a color with its own palette entry is never swapped for a similar one", () => {
  // The first is at the edge of its group, so the second is nearer to that group's middle.
  const [bright, close] = [[255, 103, 103], [247, 100, 100]];
  const counter = new ColorCounter();
  counter.add(flat(3, bright));
  counter.add(flat(3, close));
  const palette = counter.palette(255);
  const nearest = nearestIn(palette);
  for (const [r, g, b] of [bright, close]) assert.deepEqual(palette[nearest(packColor(r, g, b))].color, [r, g, b]);
});

test("pixel art keeps its flat colors, with no speckles", () => {
  const page = flat(600, [58, 141, 255]);
  for (let i = 0; i < 600; i += 2) page.set([64, 150, 250, 255], i * 4);
  const { frames } = decode(encode(30, 20, [page]));
  assert.equal(new Set(frames[0].filter((_, i) => i % 2)).size, 1);
  assert.equal(new Set(frames[0].filter((_, i) => i % 2 === 0)).size, 1);
});
