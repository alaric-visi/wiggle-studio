import type { GridSize } from "./types.ts";

/** A square with nothing drawn on it: the scene shows through. */
export const EMPTY = -1;
export const WHITE = 0xffffff;

/**
 * Squares across and down. All are 8:5, like Wiggle Studio's paper, and divide
 * exactly into the sizes movies are saved at, so squares stay square.
 */
export const GRIDS: Record<GridSize, { label: string; width: number; height: number }> = {
  chunky: { label: "Chunky squares", width: 32, height: 20 },
  medium: { label: "Medium squares", width: 64, height: 40 },
  tiny: { label: "Tiny squares", width: 128, height: 80 },
};

export const GIF_SIZE = { width: 640, height: 400 };
export const FULL_SIZE = { width: 1280, height: 800 };
export const COVER_SIZE = { width: 320, height: 200 };

export const MAX_ZOOM = 8;
/** Hide the grid when squares get smaller than this many screen pixels. */
export const MIN_GRID_CELL = 5;

/** Changes that can be undone. Pages share what they have in common, so each costs little. */
export const MAX_UNDO = 200;

/** Where the first version of Pixel Studio kept its movie. */
export const OLD_STORAGE_KEY = "pixel-studio";
