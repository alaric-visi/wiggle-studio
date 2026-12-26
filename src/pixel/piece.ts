import type { Rect } from "../types.ts";
import { EMPTY } from "./config.ts";
import type { Sticker } from "./stickers.ts";
import type { Cell, Patch, Piece } from "./types.ts";

/** A square with the color it is being painted. */
export interface PaintedCell extends Cell {
  color: number;
}

const blank = (length: number): Patch["pixels"] => new Int32Array(length).fill(EMPTY);

/** Make a piece from painted squares. Later ones go on top. Null if there are none. */
export function pieceFrom(kind: Piece["kind"], cells: Iterable<PaintedCell>): Piece | null {
  const list = [...cells];
  if (!list.length) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of list) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  const width = right - left + 1;
  const height = bottom - top + 1;
  const pixels = blank(width * height);
  for (const { x, y, color } of list) pixels[(y - top) * width + x - left] = color;
  const { color } = list[0];
  return { kind, x: left, y: top, width, height, pixels, scale: 1, color: list.every((c) => c.color === color) ? color : null };
}

export function stickerPiece({ width, height, pixels }: Sticker, middle: Cell, scale: number): Piece {
  return centered({ kind: "sticker", x: 0, y: 0, width, height, pixels, scale, color: null }, middle);
}

/** The squares it covers, as a rectangle. */
export function boundsOf({ x, y, width, height, scale }: Piece): Rect {
  return { x, y, w: width * scale, h: height * scale };
}

export function middleOf(piece: Piece): Cell {
  const { x, y, w, h } = boundsOf(piece);
  return { x: x + Math.floor(w / 2), y: y + Math.floor(h / 2) };
}

/** The piece moved so that its middle is on a square. */
export function centered(piece: Piece, at: Cell): Piece {
  const middle = middleOf(piece);
  return { ...piece, x: piece.x + at.x - middle.x, y: piece.y + at.y - middle.y };
}

/** The color a piece has at a square on the page. */
export function colorAt({ x, y, width, height, pixels, scale }: Piece, at: Cell): number {
  const column = Math.floor((at.x - x) / scale);
  const row = Math.floor((at.y - y) / scale);
  return column >= 0 && row >= 0 && column < width && row < height ? pixels[row * width + column] : EMPTY;
}

// ---------- Changing pieces ----------

/** The piece redrawn at another size, asking where each square's color comes from. */
function redrawn(piece: Piece, width: number, height: number, source: (column: number, row: number) => number): Piece {
  const pixels = blank(width * height);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) pixels[row * width + column] = piece.pixels[source(column, row)];
  }
  return { ...piece, width, height, pixels };
}

export function flipped(piece: Piece): Piece {
  const { width, height } = piece;
  return redrawn(piece, width, height, (column, row) => row * width + width - 1 - column);
}

/** A quarter turn to the right, about its middle. */
export function turned(piece: Piece): Piece {
  const { width, height } = piece;
  return centered(redrawn(piece, height, width, (column, row) => (height - 1 - column) * width + row), middleOf(piece));
}

export function resized(piece: Piece, scale: number): Piece {
  return centered({ ...piece, scale }, middleOf(piece));
}

export function recolored(piece: Piece, color: number): Piece {
  return { ...piece, color, pixels: piece.pixels.map((c) => (c === EMPTY ? EMPTY : color)) };
}

/** Rub squares out of a piece. Null if nothing is left of it; the same piece if it wasn't touched. */
export function erased(piece: Piece, cells: readonly Cell[]): Piece | null {
  const hit = cells.filter((cell) => colorAt(piece, cell) !== EMPTY);
  if (!hit.length) return piece;
  // Its own squares have to be as small as the page's before some can go.
  const { width, height, scale, x, y } = piece;
  const fine = { ...redrawn(piece, width * scale, height * scale, (column, row) => Math.floor(row / scale) * width + Math.floor(column / scale)), scale: 1 };
  for (const cell of hit) fine.pixels[(cell.y - y) * fine.width + cell.x - x] = EMPTY;
  return fine.pixels.some((c) => c !== EMPTY) ? fine : null;
}

/** Whether two pieces overlap or have squares side by side. */
export function touching(a: Piece, b: Piece): boolean {
  const { x, y, w, h } = boundsOf(a);
  for (let row = y; row < y + h; row++) {
    for (let column = x; column < x + w; column++) {
      if (colorAt(a, { x: column, y: row }) === EMPTY) continue;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (colorAt(b, { x: column + dx, y: row + dy }) !== EMPTY) return true;
      }
    }
  }
  return false;
}

function* cellsOf(piece: Piece): Generator<PaintedCell> {
  const { x, y, w, h } = boundsOf(piece);
  for (let row = y; row < y + h; row++) {
    for (let column = x; column < x + w; column++) {
      const color = colorAt(piece, { x: column, y: row });
      if (color !== EMPTY) yield { x: column, y: row, color };
    }
  }
}

/**
 * Add a line to a page's pieces. Pixel art is often drawn a square at a time, so a
 * line that touches the one before, in the same color, becomes part of it.
 */
export function withLine(pieces: readonly Piece[], line: Piece): Piece[] {
  const last = pieces.at(-1);
  if (last?.kind !== "line" || last.color !== line.color || !touching(last, line)) return [...pieces, line];
  return [...pieces.slice(0, -1), pieceFrom("line", [...cellsOf(last), ...cellsOf(line)])!];
}

// ---------- Finding pieces ----------

/**
 * The topmost piece at a square, or failing that, the nearest within reach.
 * @param reach how many squares away still counts, as small fingers miss small squares
 */
export function pickPiece(pieces: readonly Piece[], at: Cell, reach: number): Piece | null {
  const top = pieces.filter((piece) => colorAt(piece, at) !== EMPTY).at(-1);
  if (top) return top;
  let nearest: Piece | null = null;
  let distance = reach + 0.001;
  for (const piece of [...pieces].reverse()) {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const away = Math.hypot(dx, dy);
        if (away < distance && colorAt(piece, { x: at.x + dx, y: at.y + dy }) !== EMPTY) [nearest, distance] = [piece, away];
      }
    }
  }
  return nearest ?? pieces.filter((piece) => piece.kind === "shape" && isInside(boundsOf(piece), at)).at(-1) ?? null;
}

export function isInside({ x, y, w, h }: Rect, at: Cell): boolean {
  return at.x >= x && at.y >= y && at.x < x + w && at.y < y + h;
}
