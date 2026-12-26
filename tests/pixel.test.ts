import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, WHITE } from "../src/pixel/config.ts";
import { flatten, inkOf, makePage } from "../src/pixel/page.ts";
import { boxCells, brushCells, cellsBetween, matchingCells } from "../src/pixel/painting.ts";
import { boundsOf, centered, colorAt, erased, flipped, middleOf, pickPiece, pieceFrom, recolored, resized, turned, withLine } from "../src/pixel/piece.ts";
import type { Piece } from "../src/pixel/types.ts";

const RED = 0xff5b4a;
const BLUE = 0x3a8dff;

/** Make a piece from rows of characters: r and b are colors, "." is empty. */
function piece(rows: string[], x = 0, y = 0, kind: Piece["kind"] = "sticker"): Piece {
  const cells = rows.flatMap((row, dy) => [...row].flatMap((ch, dx) => (ch === "." ? [] : [{ x: x + dx, y: y + dy, color: ch === "r" ? RED : BLUE }])));
  return pieceFrom(kind, cells)!;
}

const show = ({ width, height, pixels }: Piece): string[] =>
  Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => ({ [RED]: "r", [BLUE]: "b" })[pixels[y * width + x]] ?? ".").join(""));

test("a piece is only as big as what is painted, and knows if it is one color", () => {
  const line = pieceFrom("line", [{ x: 5, y: 7, color: RED }, { x: 7, y: 8, color: RED }])!;
  assert.deepEqual([line.x, line.y, line.width, line.height, line.color], [5, 7, 3, 2, RED]);
  assert.equal(piece(["rb"]).color, null);
  assert.equal(pieceFrom("line", []), null);
});

test("flipping twice and turning four times gives the piece back", () => {
  const l = piece(["r..", "rrb"], 10, 10);
  assert.deepEqual(show(flipped(l)), ["..r", "brr"]);
  assert.deepEqual(show(flipped(flipped(l))), show(l));
  assert.deepEqual(show(turned(l)), ["rr", "r.", "b."]);
  const around = turned(turned(turned(turned(l))));
  assert.deepEqual(show(around), show(l));
  assert.deepEqual(middleOf(around), middleOf(l));
});

test("resizing keeps the middle still and the squares square", () => {
  const big = resized(piece(["rb", "br"], 10, 10), 3);
  assert.deepEqual(middleOf(big), { x: 11, y: 11 });
  assert.deepEqual([boundsOf(big).w, boundsOf(big).h], [6, 6]);
  assert.equal(colorAt(big, { x: big.x + 2, y: big.y + 2 }), RED);
  assert.equal(colorAt(big, { x: big.x + 3, y: big.y + 2 }), BLUE);
});

test("the eraser takes single squares even from an enlarged piece, and leaves the original alone", () => {
  const big = resized(piece(["r"], 10, 10), 2);
  const rubbed = erased(big, [{ x: big.x, y: big.y }])!;
  assert.deepEqual(show(rubbed), [".r", "rr"]);
  assert.equal(colorAt(big, big), RED);
  assert.equal(erased(big, [{ x: 0, y: 0 }]), big);
  assert.equal(erased(piece(["r"]), [{ x: 0, y: 0 }]), null);
});

test("touching squares of one color make one line; anything else is a new one", () => {
  const dot = (x: number, y: number, ch = "r"): Piece => piece([ch], x, y, "line");
  const joined = withLine(withLine([dot(1, 1)], dot(2, 1)), dot(2, 2));
  assert.equal(joined.length, 1);
  assert.deepEqual(show(joined[0]), ["rr", ".r"]);
  assert.equal(withLine(joined, dot(9, 9)).length, 2);
  assert.equal(withLine(joined, dot(3, 2, "b")).length, 2);
  assert.equal(withLine([piece(["r"], 1, 1)], dot(2, 1)).length, 2, "stickers stay whole");
});

test("a tap finds the top piece, then a near miss, then the inside of a box", () => {
  const under = piece(["rrr", "rrr"], 5, 5);
  const over = piece(["b"], 6, 5);
  assert.equal(pickPiece([under, over], { x: 6, y: 5 }, 0), over);
  assert.equal(pickPiece([under, over], { x: 5, y: 5 }, 3), under);
  assert.equal(pickPiece([under], { x: 9, y: 5 }, 1), null);
  assert.equal(pickPiece([under], { x: 9, y: 5 }, 2), under);
  const box = pieceFrom("shape", boxCells({ x: 0, y: 0 }, { x: 20, y: 20 }).map((at) => ({ ...at, color: RED })))!;
  assert.equal(pickPiece([box], { x: 10, y: 10 }, 1), box);
});

test("recoloring keeps the holes", () => {
  assert.deepEqual(show(recolored(piece(["r.r"]), BLUE)), ["b.b"]);
});

test("a page shows its pieces in order, cut off at its edges, over white", () => {
  const page = makePage(null, [piece(["rr"], 0, 0), centered(piece(["b"]), { x: 1, y: 0 }), piece(["r"], -5, 3), piece(["r"], 40, 3)]);
  const { pixels } = inkOf(page, "chunky");
  assert.deepEqual([...pixels.slice(0, 3)], [RED, BLUE, EMPTY]);
  assert.equal(pixels.filter((color) => color !== EMPTY).length, 2);
  assert.equal(flatten(page, "chunky").pixels[2], WHITE);
});

test("a line has no gaps and a fill stops at it", () => {
  const wall = cellsBetween({ x: 0, y: 9 }, { x: 31, y: 12 });
  wall.slice(1).forEach((cell, i) => assert.ok(Math.abs(cell.x - wall[i].x) <= 1 && Math.abs(cell.y - wall[i].y) <= 1));
  const page = makePage(null, [pieceFrom("line", wall.map((at) => ({ ...at, color: RED })))!]);
  const cells = matchingCells(flatten(page, "chunky"), { x: 0, y: 0 });
  assert.ok(cells.every(({ x, y }) => y < wall.find((w) => w.x === x)!.y));
  assert.ok(cells.length > 32 * 8);
});

test("a big brush is centered on the finger", () => {
  const cells = brushCells([{ x: 5, y: 5 }], 3);
  assert.equal(cells.length, 9);
  assert.deepEqual([cells[0], cells[8]], [{ x: 4, y: 4 }, { x: 6, y: 6 }]);
});
