/** Node has no ImageData, and the fill code only needs its size and bytes. */
class FakeImageData {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }
}
Object.assign(globalThis, { ImageData: FakeImageData });

export type Color = [r: number, g: number, b: number, a: number];

/** Build an image from rows of characters, each standing for a color. "." is transparent. */
export function imageFrom(rows: string[], colors: Record<string, Color>): ImageData {
  const image = new ImageData(rows[0].length, rows.length);
  rows.join("").split("").forEach((ch, i) => image.data.set(colors[ch] ?? [0, 0, 0, 0], i * 4));
  return image;
}
