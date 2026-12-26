import type { Point, Rect } from "../types.ts";

/** How different (summed over r, g, b and opacity) a pixel can be and still get filled. */
const TOLERANCE = 90;

export interface Region {
  /** One entry per pixel of the whole image: 1 inside the region, 0 outside. */
  mask: Uint8Array;
  bounds: Rect;
}

/**
 * The area of similar color around a point. Transparent pixels count as white
 * paper, but opacity counts too, so a white outline still holds paint in.
 */
export function findRegion(image: ImageData, start: Point): Region | null {
  const { width, height, data } = image;
  const sx = Math.floor(start.x);
  const sy = Math.floor(start.y);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return null;

  const pixels = new Uint32Array(data.buffer, data.byteOffset, width * height);
  const first = (sy * width + sx) * 4;
  const firstAlpha = data[first + 3];
  const onPaper = (channel: number, alpha: number): number => 255 + ((channel - 255) * alpha) / 255;
  const target = [0, 1, 2].map((c) => onPaper(data[first + c], firstAlpha));

  // Neighbouring pixels are usually identical, so remember the last answer.
  let lastPixel = pixels[sy * width + sx];
  let lastAnswer = true;
  const similar = (p: number): boolean => {
    if (pixels[p] === lastPixel) return lastAnswer;
    lastPixel = pixels[p];
    const i = p * 4;
    const alpha = data[i + 3];
    const difference =
      Math.abs(onPaper(data[i], alpha) - target[0]) +
      Math.abs(onPaper(data[i + 1], alpha) - target[1]) +
      Math.abs(onPaper(data[i + 2], alpha) - target[2]) +
      Math.abs(alpha - firstAlpha);
    lastAnswer = difference <= TOLERANCE;
    return lastAnswer;
  };

  const mask = new Uint8Array(width * height);
  const open = (p: number): boolean => mask[p] === 0 && similar(p);
  let [minX, maxX, minY, maxY] = [sx, sx, sy, sy];

  // Scanline fill: take a whole run of a row at once, then queue the runs above and below it.
  const stack = [sy * width + sx];
  while (stack.length) {
    const p = stack.pop()!;
    if (!open(p)) continue;
    const y = Math.floor(p / width);
    const rowStart = y * width;
    const rowEnd = rowStart + width;
    let left = p;
    while (left > rowStart && open(left - 1)) left--;
    let above = false;
    let below = false;
    let q = left;
    for (; q < rowEnd && open(q); q++) {
      mask[q] = 1;
      const canRise = y > 0 && open(q - width);
      if (canRise && !above) stack.push(q - width);
      above = canRise;
      const canDrop = y < height - 1 && open(q + width);
      if (canDrop && !below) stack.push(q + width);
      below = canDrop;
    }
    minX = Math.min(minX, left - rowStart);
    maxX = Math.max(maxX, q - 1 - rowStart);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return { mask, bounds: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } };
}

/** The region as runs of pixels (row, start, stop), which take far less memory than a picture. */
export function toRuns({ mask, bounds }: Region, width: number): Int16Array {
  const runs: number[] = [];
  for (let y = bounds.y; y < bounds.y + bounds.h; y++) {
    const row = y * width;
    const end = row + bounds.x + bounds.w;
    for (let p = row + bounds.x; p < end; p++) {
      if (!mask[p]) continue;
      const start = p;
      while (p < end && mask[p]) p++;
      runs.push(y, start - row, p - row);
    }
  }
  return Int16Array.from(runs);
}

export function fromRuns(runs: Int16Array, bounds: Rect, width: number, height: number): Region {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < runs.length; i += 3) {
    const row = runs[i] * width;
    mask.fill(1, row + runs[i + 1], row + runs[i + 2]);
  }
  return { mask, bounds };
}

/** The region as a picture, grown outwards by `grow` pixels. It covers `bounds` grown by the same amount. */
export function regionPicture({ mask, bounds }: Region, width: number, height: number, grow: number): ImageData {
  const w = bounds.w + grow * 2;
  const h = bounds.h + grow * 2;
  const picture = new ImageData(w, h);
  const out = new Uint32Array(picture.data.buffer);
  const solid = 0xffffffff;
  for (let y = bounds.y; y < bounds.y + bounds.h; y++) {
    for (let x = bounds.x; x < bounds.x + bounds.w; x++) {
      const p = y * width + x;
      if (!mask[p]) continue;
      const o = (y - bounds.y + grow) * w + (x - bounds.x + grow);
      out[o] = solid;
      if (!grow) continue;
      // Only the region's border needs growing.
      const inner = x > 0 && x < width - 1 && y > 0 && y < height - 1 && mask[p - 1] && mask[p + 1] && mask[p - width] && mask[p + width];
      if (inner) continue;
      for (let dy = -grow; dy <= grow; dy++) out.fill(solid, o + dy * w - grow, o + dy * w + grow + 1);
    }
  }
  return picture;
}
