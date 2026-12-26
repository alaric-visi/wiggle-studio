import { noiseTile, seeded } from "../random.ts";
import type { Rect } from "../types.ts";

/** The furthest a wobble moves any part of a drawing, in pixels. */
export const WOBBLE_REACH = 9;
const TILE = 512;

interface Shifts {
  x: Float32Array;
  y: Float32Array;
}

/** The latest wobbles, as one is often needed for many marks in a row. */
const recent = new Map<number, Shifts>();

function shiftsFor(seed: number): Shifts {
  let shifts = recent.get(seed);
  if (!shifts) {
    const random = seeded(seed);
    shifts = { x: noiseTile(TILE, 7, random), y: noiseTile(TILE, 7, random) };
    recent.set(seed, shifts);
    if (recent.size > 2) recent.delete(recent.keys().next().value!);
  }
  return shifts;
}

/**
 * Nudge every part of a drawing by a smoothly varying amount, as if it had been
 * traced by hand. The nudge depends only on the seed and the place on the paper.
 * @param area the part of the paper the image shows
 */
export function wobble(image: ImageData, area: Rect, seed: number): ImageData {
  const { width, height } = image;
  const shifts = shiftsFor(seed);
  const source = new Uint32Array(image.data.buffer);
  const result = new ImageData(width, height);
  const out = new Uint32Array(result.data.buffer);
  for (let y = 0; y < height; y++) {
    const row = ((y + area.y) % TILE) * TILE;
    for (let x = 0; x < width; x++) {
      const n = row + ((x + area.x) % TILE);
      const sx = Math.round(x + (shifts.x[n] - 0.5) * 2 * WOBBLE_REACH);
      const sy = Math.round(y + (shifts.y[n] - 0.5) * 2 * WOBBLE_REACH);
      if (sx >= 0 && sy >= 0 && sx < width && sy < height) out[y * width + x] = source[sy * width + sx];
    }
  }
  return result;
}
