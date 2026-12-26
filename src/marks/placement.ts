import type { Point, Rect } from "../types.ts";

/** Where a mark sits: its middle, how long its longer side is, its turn in radians, and whether it's flipped. */
export interface Placement extends Point {
  size: number;
  angle: number;
  flipped: boolean;
}

/** The six numbers canvas uses to move, turn and stretch what it draws. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/** The placement that leaves something exactly where it was drawn. */
export function whereDrawn({ x, y, w, h }: Rect): Placement {
  return { x: x + w / 2, y: y + h / 2, size: Math.max(w, h), angle: 0, flipped: false };
}

/** Takes a point in something's own box to its place on the paper. */
export function matrixFor(at: Placement, box: Rect): Matrix {
  const scale = at.size / Math.max(box.w, box.h);
  const cos = Math.cos(at.angle) * scale;
  const sin = Math.sin(at.angle) * scale;
  const flip = at.flipped ? -1 : 1;
  const middle = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const [a, b, c, d] = [cos * flip, sin * flip, -sin, cos];
  return [a, b, c, d, at.x - a * middle.x - c * middle.y, at.y - b * middle.x - d * middle.y];
}

export function apply([a, b, c, d, e, f]: Matrix, { x, y }: Point): Point {
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}

export function invert([a, b, c, d, e, f]: Matrix): Matrix {
  const det = a * d - b * c;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

/** The upright rectangle that holds a box once it has been placed. */
export function boundsThrough(matrix: Matrix, { x, y, w, h }: Rect): Rect {
  const corners = [{ x, y }, { x: x + w, y }, { x, y: y + h }, { x: x + w, y: y + h }].map((p) => apply(matrix, p));
  const left = Math.min(...corners.map((p) => p.x));
  const top = Math.min(...corners.map((p) => p.y));
  return { x: left, y: top, w: Math.max(...corners.map((p) => p.x)) - left, h: Math.max(...corners.map((p) => p.y)) - top };
}
