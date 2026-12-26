import type { StrokeRecord } from "../drawing/stroke.ts";
import { grow, intersect } from "../rect.ts";
import type { FillId, Point, Rect, ShapeId } from "../types.ts";
import { boundsThrough, invert, type Matrix, matrixFor, type Placement } from "./placement.ts";
import { WOBBLE_REACH } from "./wobble.ts";

// Everything on a page is a mark: a sticker, a shape, a line, a fill, or a picture
// from before marks were remembered. The page's canvas shows them all, drawn in order.
// Marks are never changed in place, so pages and the undo history can share them.

export type StickerLook = { kind: "sticker"; id: string; color: string };
export type ShapeLook = { kind: "shape"; shape: ShapeId; color: string; filled: boolean; line: number; box: Rect };
export type StrokeLook = { kind: "stroke" } & StrokeRecord;
export type FillLook = {
  kind: "fill";
  fill: FillId;
  color: string;
  /** Which pixels are filled: a row, where the run starts and where it stops, over and over. */
  runs: Int16Array;
  bounds: Rect;
};
export type PictureLook = { kind: "picture"; blob: Blob; box: Rect };

export type Look = StickerLook | ShapeLook | StrokeLook | FillLook | PictureLook;

/** A rub of the eraser. It belongs to the mark, so it moves along with it. */
export interface Cut {
  readonly stroke: StrokeRecord;
  /** From the paper, where the rubbing was done, back to the mark's own box. */
  readonly toMark: Matrix;
}

export interface Mark {
  readonly look: Look;
  /** What the child sees as its edges, in the coordinates it was drawn in. */
  readonly box: Rect;
  /** How far outside the box it may paint. */
  readonly margin: number;
  readonly at: Placement;
  readonly cuts: readonly Cut[];
  /** One number for each time it was wiggled. The same number always gives the same wobble. */
  readonly wobbles: readonly number[];
}

export function matrixOf(mark: Mark): Matrix {
  return matrixFor(mark.at, mark.box);
}

/** The area of paper a mark may paint on. */
export function boundsOf(mark: Mark): Rect {
  return grow(boundsThrough(matrixOf(mark), grow(mark.box, mark.margin)), mark.wobbles.length * WOBBLE_REACH + 1);
}

/** Rub out part of every mark the eraser touched. */
export function eraseFrom(marks: readonly Mark[], stroke: StrokeRecord, area: Rect): Mark[] {
  return marks.map((mark) =>
    intersect(boundsOf(mark), area) ? { ...mark, cuts: [...mark.cuts, { stroke, toMark: invert(matrixOf(mark)) }] } : mark);
}

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
