import type { RGB } from "../types.ts";

/** Colors are counted at 5 bits per channel: 32,768 possible keys. */
const KEYS = 1 << 15;

export function packColor(r: number, g: number, b: number): number {
  return ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
}

const SHIFTS = [10, 5, 0] as const;
const channel = (key: number, shift: number): number => (key >> shift) & 31;

/** A group of similar colors that will share one palette entry. */
interface Box {
  keys: number[];
  count: number;
  /** The channel these colors differ most in. */
  shift: number;
  /** How much splitting this box would help. */
  weight: number;
}

/** One of the colors chosen for a movie. */
export interface PaletteEntry {
  color: RGB;
  /** The only packed color it stands for, or null if it is shared. */
  key: number | null;
}

/** Counts the colors in a movie, then picks the best few to stand for them all. */
export class ColorCounter {
  private readonly counts = new Uint32Array(KEYS);
  private readonly sums = [new Float64Array(KEYS), new Float64Array(KEYS), new Float64Array(KEYS)];

  add(pixels: Uint8ClampedArray, every = 1): void {
    const [reds, greens, blues] = this.sums;
    for (let i = 0; i < pixels.length; i += 4 * every) {
      const key = packColor(pixels[i], pixels[i + 1], pixels[i + 2]);
      this.counts[key]++;
      reds[key] += pixels[i];
      greens[key] += pixels[i + 1];
      blues[key] += pixels[i + 2];
    }
  }

  /** Median cut: keep splitting the most varied group in two until there are enough. */
  palette(size: number): PaletteEntry[] {
    const used: number[] = [];
    this.counts.forEach((count, key) => { if (count) used.push(key); });
    if (!used.length) return [];
    const boxes = [this.box(used)];
    while (boxes.length < size) {
      const widest = boxes.reduce((best, box) => (box.weight > best.weight ? box : best));
      if (widest.weight === 0) break;
      boxes.splice(boxes.indexOf(widest), 1, ...this.split(widest));
    }
    return boxes.map((box) => ({ color: this.average(box), key: box.keys.length === 1 ? box.keys[0] : null }));
  }

  private box(keys: number[]): Box {
    let count = 0;
    for (const key of keys) count += this.counts[key];
    let shift = 0;
    let range = -1;
    for (const s of SHIFTS) {
      let low = 31;
      let high = 0;
      for (const key of keys) {
        low = Math.min(low, channel(key, s));
        high = Math.max(high, channel(key, s));
      }
      if (high - low > range) {
        range = high - low;
        shift = s;
      }
    }
    // The square root stops large flat areas from taking every entry.
    return { keys, count, shift, weight: range * Math.sqrt(count) };
  }

  private split({ keys, count, shift }: Box): [Box, Box] {
    const sorted = [...keys].sort((a, b) => channel(a, shift) - channel(b, shift));
    let seen = 0;
    let middle = 1;
    for (let i = 0; i < sorted.length - 1; i++) {
      seen += this.counts[sorted[i]];
      middle = i + 1;
      if (seen * 2 >= count) break;
    }
    return [this.box(sorted.slice(0, middle)), this.box(sorted.slice(middle))];
  }

  private average({ keys, count }: Box): RGB {
    const mean = (sums: Float64Array): number => Math.round(keys.reduce((total, key) => total + sums[key], 0) / count);
    return [mean(this.sums[0]), mean(this.sums[1]), mean(this.sums[2])];
  }
}

/** Finds the closest palette entry for a packed color, remembering answers. */
export function nearestIn(palette: PaletteEntry[]): (key: number) => number {
  const known = new Int16Array(KEYS).fill(-1);
  // A color with an entry to itself always gets it, even if a neighbor's looks closer.
  palette.forEach(({ key }, i) => { if (key !== null) known[key] = i; });
  return (key) => {
    if (known[key] >= 0) return known[key];
    const [r, g, b] = SHIFTS.map((shift) => channel(key, shift) * 8 + 4);
    let best = 0;
    let bestDistance = Infinity;
    palette.forEach(({ color: p }, i) => {
      const distance = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    return (known[key] = best);
  };
}
