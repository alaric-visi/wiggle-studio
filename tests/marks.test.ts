import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers.ts";
import { type Color, imageFrom } from "./helpers.ts";
import { findRegion, fromRuns, toRuns } from "../src/drawing/flood-fill.ts";
import { moving, turning } from "../src/marks/drags.ts";
import { boundsOf, distanceToSegment, eraseFrom, type Mark, matrixOf } from "../src/marks/mark.ts";
import { apply, boundsThrough, invert, matrixFor, whereDrawn } from "../src/marks/placement.ts";
import { wobble } from "../src/marks/wobble.ts";

const box = { x: 10, y: 20, w: 100, h: 50 };
const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const markAt = (at = whereDrawn(box)): Mark => ({ look: { kind: "sticker", id: "dog", color: "" }, box, margin: 5, at, cuts: [], wobbles: [] });

test("something that hasn't been moved is drawn exactly where it was", () => {
  for (const p of [{ x: 10, y: 20 }, { x: 77.3, y: 41.9 }]) assert.deepEqual(apply(matrixFor(whereDrawn(box), box), p), p);
});

test("moving, turning, flipping and resizing can be worked backwards", () => {
  const matrix = matrixFor({ x: 400, y: 300, size: 260, angle: 1.1, flipped: true }, box);
  const p = apply(invert(matrix), apply(matrix, { x: 33, y: 44 }));
  near(p.x, 33);
  near(p.y, 44);
});

test("a quarter turn swaps width and height", () => {
  const { x, y, w, h } = boundsThrough(matrixFor({ ...whereDrawn(box), angle: Math.PI / 2 }, box), box);
  near(w, 50);
  near(h, 100);
  near(x + w / 2, 60);
  near(y + h / 2, 45);
});

test("a mark's bounds take in its margin and any wobble", () => {
  assert.ok(boundsOf(markAt()).x <= 5);
  assert.ok(boundsOf({ ...markAt(), wobbles: [1] }).x <= 5 - 9);
});

test("the eraser only changes marks it reaches, and leaves the originals alone", () => {
  const stroke = { brush: "eraser", color: "", size: 10, seed: 1, mirrorAt: null, points: new Float32Array(6) } as const;
  const marks = [markAt(), markAt({ ...whereDrawn(box), x: 900 })];
  const after = eraseFrom(marks, stroke, { x: 0, y: 0, w: 200, h: 200 });
  assert.equal(after[0].cuts.length, 1);
  assert.equal(after[1], marks[1]);
  assert.equal(marks[0].cuts.length, 0);
  assert.deepEqual(apply(matrixOf(marks[0]), apply(after[0].cuts[0].toMark, { x: 50, y: 40 })), { x: 50, y: 40 });
});

test("a fill survives being stored as runs", () => {
  const ink: Record<string, Color> = { "#": [0, 0, 0, 255] };
  const region = findRegion(imageFrom(["..#....", "#.#.##.", "..#.#..", ".##.#.#", "....#.."], ink), { x: 0, y: 0 })!;
  assert.deepEqual(fromRuns(toRuns(region, 7), region.bounds, 7, 5).mask, region.mask);
});

test("distance to a line stops at its ends", () => {
  assert.equal(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 3);
  assert.equal(distanceToSegment({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 5);
  assert.equal(distanceToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 }), 5);
});

test("part of a page wobbles just as it does when the whole page is wobbled", () => {
  const whole = new ImageData(60, 40);
  new Uint32Array(whole.data.buffer).forEach((_, i, all) => { all[i] = i + 1; });
  const part = new ImageData(40, 30);
  const [from, to] = [new Uint32Array(whole.data.buffer), new Uint32Array(part.data.buffer)];
  for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) to[y * 40 + x] = from[(y + 5) * 60 + x + 10];
  const a = new Uint32Array(wobble(whole, { x: 0, y: 0, w: 60, h: 40 }, 42).data.buffer);
  const b = new Uint32Array(wobble(part, { x: 10, y: 5, w: 40, h: 30 }, 42).data.buffer);
  for (let y = 9; y < 21; y++) for (let x = 9; x < 31; x++) assert.equal(b[y * 40 + x], a[(y + 5) * 60 + x + 10]);
});

test("dragging keeps a mark's middle on the paper", () => {
  const drag = moving({ x: 0, y: 0 }, whereDrawn(box));
  assert.deepEqual(drag({ x: 40, y: 5 }), { ...whereDrawn(box), x: 100, y: 50 });
  assert.equal(drag({ x: -900, y: 0 }).x, 0);
  assert.equal(drag({ x: 9000, y: 0 }).x, 1600);
});

test("pulling the handle turns and resizes, and settles on straight", () => {
  const at = whereDrawn({ x: 0, y: 0, w: 200, h: 200 });
  const drag = turning({ x: 200, y: 100 }, at);
  const quarter = drag({ x: 104, y: 300 });
  assert.equal(quarter.angle, Math.PI / 2);
  assert.ok(Math.abs(quarter.size - 400) < 1);
  assert.equal(drag({ x: 100, y: 100 }).size, 40);
});
