export type Tool = "pen" | "rainbow" | "spray" | "fill" | "stamp" | "eraser";

/** Index into the small / medium / big entries of each brush in SIZES. */
export type SizeIndex = 0 | 1 | 2;

export interface Point {
  x: number;
  y: number;
}

export type RGB = readonly [r: number, g: number, b: number];

/** One page of the flipbook. */
export interface Frame {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Snapshots taken before each change, oldest first. */
  undo: ImageData[];
  /** This page's canvas in the strip, once the strip has been built. */
  thumb: HTMLCanvasElement | null;
}
