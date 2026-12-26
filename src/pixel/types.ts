import type { PixelSceneId } from "./scenes.ts";

export type PixelTool = "move" | "draw" | "fill" | "shape" | "sticker" | "scene" | "eraser";

export type GridSize = "chunky" | "medium" | "tiny";

/** A square on the grid. */
export interface Cell {
  x: number;
  y: number;
}

/** Row by row, each square is a 0xRRGGBB color or EMPTY. */
export type Pixels = Int32Array<ArrayBuffer>;

/** Pixels with their size, so squares can be found by x and y. */
export interface Patch {
  readonly width: number;
  readonly height: number;
  readonly pixels: Pixels;
}

/**
 * One thing on a page: a sticker, a line, a box, a fill. Pieces are never changed
 * in place, so pages and the undo history can share them.
 */
export interface Piece extends Patch {
  readonly kind: "sticker" | "line" | "shape" | "fill" | "picture";
  /** The square its top left corner is on. */
  readonly x: number;
  readonly y: number;
  /** Squares on the page for each of its own. */
  readonly scale: number;
  /** Its color, if it is all one color that can be changed. */
  readonly color: number | null;
}

/** A page is never changed in place either. */
export interface PixelPage {
  readonly scene: PixelSceneId | null;
  /** Bottom first. */
  readonly pieces: readonly Piece[];
}

export interface PixelMovie {
  readonly grid: GridSize;
  readonly pages: readonly PixelPage[];
  readonly current: number;
}
