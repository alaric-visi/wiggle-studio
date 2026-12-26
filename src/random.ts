export type Random = () => number;

/** Repeatable random numbers from 0 to 1, so art made from a seed always looks the same. */
export function seeded(seed: number): Random {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(random: Random, low: number, high: number): number {
  return low + random() * (high - low);
}

export function pick<T>(random: Random, list: readonly T[]): T {
  return list[Math.floor(random() * list.length)];
}

/** Smooth noise from 0 to 1 that repeats seamlessly every `size` pixels. */
export function noiseTile(size: number, cells: number, random: Random): Float32Array {
  const grid = Float32Array.from({ length: cells * cells }, random);
  const out = new Float32Array(size * size);
  const ease = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * cells;
    const y0 = Math.floor(gy);
    const ty = ease(gy - y0);
    const rowA = y0 * cells;
    const rowB = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells;
      const x0 = Math.floor(gx);
      const x1 = (x0 + 1) % cells;
      const tx = ease(gx - x0);
      const top = grid[rowA + x0] * (1 - tx) + grid[rowA + x1] * tx;
      const bottom = grid[rowB + x0] * (1 - tx) + grid[rowB + x1] * tx;
      out[y * size + x] = top * (1 - ty) + bottom * ty;
    }
  }
  return out;
}
