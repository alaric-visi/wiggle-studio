import assert from "node:assert/strict";
import { test } from "node:test";
import { type Color, imageFrom } from "./helpers.ts";
import { findRegion, regionPicture } from "../src/drawing/flood-fill.ts";

const colors: Record<string, Color> = { "#": [29, 43, 90, 255], w: [255, 255, 255, 255], y: [255, 201, 60, 105] };
const ring = (c: string): string[] => [".......", `.${c.repeat(5)}.`, `.${c}...${c}.`, `.${c}...${c}.`, `.${c.repeat(5)}.`, "......."];
const count = (mask: Uint8Array): number => mask.reduce((sum, v) => sum + v, 0);

test("a fill stays inside an outline", () => {
  const region = findRegion(imageFrom(ring("#"), colors), { x: 3, y: 2 })!;
  assert.equal(count(region.mask), 6);
  assert.deepEqual(region.bounds, { x: 2, y: 2, w: 3, h: 2 });
});

test("a white outline on empty paper holds paint in", () => {
  assert.equal(count(findRegion(imageFrom(ring("w"), colors), { x: 3, y: 2 })!.mask), 6);
});

test("the thinnest patch of pale crayon holds paint in", () => {
  assert.equal(count(findRegion(imageFrom(ring("y"), colors), { x: 3, y: 2 })!.mask), 6);
});

test("a fill reaches round corners in every direction", () => {
  const maze = ["..#....", "#.#.##.", "..#.#..", ".##.#.#", "....#.."];
  const empty = maze.join("").split("").filter((c) => c === ".").length;
  assert.equal(count(findRegion(imageFrom(maze, colors), { x: 0, y: 0 })!.mask), empty);
});

test("a tap off the paper fills nothing", () => {
  assert.equal(findRegion(imageFrom(["..", ".."], colors), { x: -1, y: 0 }), null);
  assert.equal(findRegion(imageFrom(["..", ".."], colors), { x: 2, y: 0 }), null);
});

test("the grown picture covers a border around the region", () => {
  const region = findRegion(imageFrom(ring("#"), colors), { x: 3, y: 2 })!;
  const solid = (picture: ImageData): number => picture.data.filter((v, i) => i % 4 === 3 && v === 255).length;
  assert.equal(solid(regionPicture(region, 7, 6, 0)), 3 * 2);
  assert.equal(solid(regionPicture(region, 7, 6, 2)), 7 * 6);
});
