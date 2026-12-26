import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, union } from "../src/rect.ts";

test("clip grows to whole pixels and stays on the paper", () => {
  assert.deepEqual(clip({ x: -3.5, y: 2.2, w: 10, h: 3.1 }, 100, 50), { x: 0, y: 2, w: 7, h: 4 });
  assert.equal(clip({ x: 120, y: 0, w: 10, h: 10 }, 100, 50), null);
  assert.equal(clip(null, 100, 50), null);
});

test("union covers both areas", () => {
  assert.deepEqual(union({ x: 5, y: 5, w: 5, h: 5 }, { x: 0, y: 8, w: 2, h: 10 }), { x: 0, y: 5, w: 10, h: 13 });
});
