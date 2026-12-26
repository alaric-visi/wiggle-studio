import type { Cell, Patch } from "./types.ts";

/** Top-left square of a brush of the given size held at a square. */
export const brushStart = (at: number, size: number): number => at - Math.floor((size - 1) / 2);

/** The squares a brush covers when it is held at each of these. */
export function brushCells(path: Cell[], size: number): Cell[] {
  return path.flatMap((at) =>
    Array.from({ length: size * size }, (_, i) => ({
      x: brushStart(at.x, size) + (i % size),
      y: brushStart(at.y, size) + Math.floor(i / size),
    })));
}

/** Every square on a straight line, with no gaps (Bresenham). */
export function cellsBetween(from: Cell, to: Cell): Cell[] {
  const cells: Cell[] = [];
  const dx = Math.abs(to.x - from.x);
  const dy = -Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  let { x, y } = from;
  let error = dx + dy;
  for (;;) {
    cells.push({ x, y });
    if (x === to.x && y === to.y) return cells;
    const doubled = error * 2;
    if (doubled >= dy) { error += dy; x += stepX; }
    if (doubled <= dx) { error += dx; y += stepY; }
  }
}

/** The outline of a box between two opposite corners. */
export function boxCells(a: Cell, b: Cell): Cell[] {
  const topRight = { x: b.x, y: a.y };
  const bottomLeft = { x: a.x, y: b.y };
  return [
    ...cellsBetween(a, topRight), ...cellsBetween(topRight, b),
    ...cellsBetween(b, bottomLeft), ...cellsBetween(bottomLeft, a),
  ];
}

/**
 * The patch of matching color around a square.
 * @param seen the page as it looks, scene included, so the fill stops where the child expects
 */
export function matchingCells({ pixels, width, height }: Patch, at: Cell): Cell[] {
  const start = at.y * width + at.x;
  const done = new Uint8Array(width * height);
  const cells: Cell[] = [];
  const stack = [start];
  for (let i = stack.pop(); i !== undefined; i = stack.pop()) {
    if (done[i] || pixels[i] !== pixels[start]) continue;
    done[i] = 1;
    const x = i % width;
    const y = Math.floor(i / width);
    cells.push({ x, y });
    if (x > 0) stack.push(i - 1);
    if (x < width - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - width);
    if (y < height - 1) stack.push(i + width);
  }
  return cells;
}
