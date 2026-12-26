import type { BrushId } from "./drawing/brushes.ts";
import type { FillId } from "./drawing/fills.ts";
import type { ShapeId } from "./drawing/shapes.ts";
import type { SceneId } from "./art/scenes.ts";
import type { Mark } from "./marks/mark.ts";

export type Tool = "move" | "draw" | "fill" | "shape" | "sticker" | "scene" | "eraser";
export type { BrushId, FillId, SceneId, ShapeId };

/** Small, medium or big. */
export type SizeIndex = 0 | 1 | 2;

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  w: number;
  h: number;
}

export type RGB = readonly [r: number, g: number, b: number];

/**
 * One page of the flipbook. The drawing lives in `canvas` while the page is
 * open and in `blob` (a PNG) once it has been compressed. A page with neither is blank.
 */
export interface Page {
  readonly id: string;
  scene: SceneId;
  /** Everything drawn on the page, bottom first. The canvas shows them all. */
  marks: readonly Mark[];
  canvas: HTMLCanvasElement | null;
  blob: Blob | null;
  /** Goes up with every edit. The blob is up to date when blobVersion matches. */
  version: number;
  blobVersion: number;
  /** The marks as they were when the blob was made, so the two are always saved as a pair. */
  blobMarks: readonly Mark[];
  readonly thumb: HTMLCanvasElement;
}
