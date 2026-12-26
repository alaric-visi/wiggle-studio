import assert from "node:assert/strict";
import { test } from "node:test";
import { type Change, History, together } from "../src/movie/history.ts";

/** A change to one letter of a shared list. */
function letter(log: string[], name: string, bytes = 1): Change {
  let made = true;
  log.push(name);
  return {
    bytes,
    flip() {
      if (made) log.splice(log.lastIndexOf(name), 1);
      else log.push(name);
      made = !made;
    },
  };
}

test("undo and redo step back and forth", async () => {
  const log: string[] = [];
  const history = new History(100);
  history.push(letter(log, "a"));
  history.push(letter(log, "b"));
  await history.undo();
  assert.deepEqual(log, ["a"]);
  await history.undo();
  assert.deepEqual(log, []);
  assert.equal(await history.undo(), false);
  await history.redo();
  await history.redo();
  assert.deepEqual(log, ["a", "b"]);
  assert.equal(await history.redo(), false);
});

test("a new change clears redo", async () => {
  const log: string[] = [];
  const history = new History(100);
  history.push(letter(log, "a"));
  await history.undo();
  history.push(letter(log, "b"));
  assert.equal(history.canRedo, false);
});

test("the oldest changes are dropped to stay within budget, but never the newest", () => {
  const history = new History(100);
  for (let i = 0; i < 10; i++) history.push(letter([], "x", 40));
  assert.equal(history.bytes, 80);
  history.push(letter([], "huge", 500));
  assert.equal(history.bytes, 500);
  assert.equal(history.canUndo, true);
});

test("grouped changes undo last-first and redo in order", async () => {
  const steps: string[] = [];
  const note = (name: string): Change => ({ bytes: 1, flip: () => void steps.push(name) });
  const group = together([note("1"), note("2"), note("3")]);
  await group.flip();
  await group.flip();
  await group.flip();
  assert.equal(steps.join(""), "321123321");
});

test("a second undo is ignored while one is running", async () => {
  const history = new History(100);
  let flips = 0;
  const slow: Change = { bytes: 1, flip: async () => { await new Promise((r) => setTimeout(r, 5)); flips++; } };
  history.push(slow);
  history.push(slow);
  assert.deepEqual(await Promise.all([history.undo(), history.undo()]), [true, false]);
  assert.equal(flips, 1);
});

test("a change that fails to undo can be tried again", async () => {
  const history = new History(100);
  history.push({ bytes: 1, flip: () => Promise.reject(new Error("no")) });
  await assert.rejects(history.undo());
  assert.equal(history.canUndo, true);
  assert.equal(history.canRedo, false);
});
