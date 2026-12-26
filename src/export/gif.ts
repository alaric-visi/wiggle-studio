import { ByteWriter } from "./byte-writer.ts";
import { writeLzw } from "./lzw.ts";
import { ColorCounter, nearestIn, packColor } from "./palette.ts";

/** One palette entry is kept back to mean "same as the page before". */
const COLORS = 255;
const SAME = 255;

/** An ordered dither: a fixed pattern of nudges that hides the steps between palette colors. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n / 16 - 0.47) * 14);

const clamp = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);

/**
 * Builds a looping GIF one page at a time, so a long movie never has to be in
 * memory at once. Count every page's colors first, then add every page.
 */
export class GifEncoder {
  private readonly width: number;
  private readonly height: number;
  private readonly delay: number;
  private readonly counter = new ColorCounter();
  private readonly out = new ByteWriter();
  private nearest: ((key: number) => number) | null = null;
  /** False when every color has its own palette entry, as in pixel art, so there are no steps to hide. */
  private dithers = true;
  private previous: Uint8Array | null = null;

  /** @param delay time per page, in hundredths of a second */
  constructor(width: number, height: number, delay: number) {
    this.width = width;
    this.height = height;
    this.delay = delay;
  }

  countColors(pixels: Uint8ClampedArray): void {
    this.counter.add(pixels, 3);
  }

  addPage(pixels: Uint8ClampedArray): void {
    this.nearest ??= this.start();
    const { out, width, height } = this;

    // Graphic control: how long to show this page, and which entry is see-through
    out.byte(0x21, 0xf9, 4, 0b0000_0101);
    out.word(this.delay);
    out.byte(SAME, 0);

    // Image descriptor: the full page
    out.byte(0x2c);
    out.word(0);
    out.word(0);
    out.word(width);
    out.word(height);
    out.byte(0);

    const indexes = this.toIndexes(pixels, this.nearest);
    const { previous } = this;
    writeLzw(previous ? indexes.map((index, i) => (index === previous[i] ? SAME : index)) : indexes, out);
    this.previous = indexes;
  }

  finish(): Uint8Array<ArrayBuffer> {
    this.out.byte(0x3b);
    return this.out.finish();
  }

  /** Write the header and palette. */
  private start(): (key: number) => number {
    const { out } = this;
    const palette = this.counter.palette(COLORS);
    this.dithers = palette.some(({ key }) => key === null);
    out.text("GIF89a");
    out.word(this.width);
    out.word(this.height);
    out.byte(0xf7, 0, 0);
    for (let i = 0; i <= COLORS; i++) out.byte(...(palette[i]?.color ?? [0, 0, 0]));

    // Loop forever
    out.byte(0x21, 0xff, 11);
    out.text("NETSCAPE2.0");
    out.byte(3, 1);
    out.word(0);
    out.byte(0);
    return nearestIn(palette);
  }

  private toIndexes(pixels: Uint8ClampedArray, nearest: (key: number) => number): Uint8Array {
    const { width, dithers } = this;
    const indexes = new Uint8Array(width * this.height);
    for (let i = 0; i < indexes.length; i++) {
      const nudge = dithers ? DITHER[(Math.floor(i / width) % 4) * 4 + ((i % width) % 4)] : 0;
      const p = i * 4;
      indexes[i] = nearest(packColor(clamp(pixels[p] + nudge), clamp(pixels[p + 1] + nudge), clamp(pixels[p + 2] + nudge)));
    }
    return indexes;
  }
}
