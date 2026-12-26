import type { Point, Rect } from "./types.ts";

/** The square that holds a circle. */
export function around(x: number, y: number, radius: number): Rect {
  return { x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 };
}

/** The rectangle with these two points as opposite corners. */
export function between(a: Point, b: Point): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

/** The same rectangle with a margin on every side. */
export function grow({ x, y, w, h }: Rect, margin: number): Rect {
  return { x: x - margin, y: y - margin, w: w + margin * 2, h: h + margin * 2 };
}

export function union(a: Rect | null, b: Rect): Rect {
  if (!a) return b;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/** The part two rectangles share. Null if they don't meet. */
export function intersect(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** Grow to whole pixels and trim to a width × height area. Null if nothing is left. */
export function clip(r: Rect | null, width: number, height: number): Rect | null {
  if (!r) return null;
  const x = Math.max(0, Math.floor(r.x));
  const y = Math.max(0, Math.floor(r.y));
  const w = Math.min(width, Math.ceil(r.x + r.w)) - x;
  const h = Math.min(height, Math.ceil(r.y + r.h)) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
