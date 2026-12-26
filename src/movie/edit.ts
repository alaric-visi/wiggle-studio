import { HEIGHT, UNDO_BUDGET, WIDTH } from "../config.ts";
import { context2d } from "../dom.ts";
import { emit } from "../events.ts";
import type { Mark } from "../marks/mark.ts";
import { loadMarks, paintMarks } from "../marks/render.ts";
import { clip } from "../rect.ts";
import { play } from "../sound.ts";
import { state } from "../state.ts";
import type { Page, Rect } from "../types.ts";
import { type Change, History } from "./history.ts";
import { drawThumb, openPage } from "./page.ts";
import { ready } from "./playback.ts";

export const history = new History(UNDO_BUDGET);

/** Change an open page's drawing without making it undoable. The marks are what it shows afterwards. */
export function changeInk(page: Page, marks: readonly Mark[], paint: (ctx: CanvasRenderingContext2D) => void): void {
  if (!page.canvas) throw new Error("Page isn't open");
  const ctx = context2d(page.canvas);
  ctx.save();
  paint(ctx);
  ctx.restore();
  page.marks = marks;
  page.version++;
  drawThumb(page);
  emit("ink", page);
}

/**
 * Draw on part of an open page, keeping what was there so it can be undone.
 * Only the given rectangle is remembered, so small marks cost little memory.
 */
export function editInk(page: Page, marks: readonly Mark[], rect: Rect, paint: (ctx: CanvasRenderingContext2D) => void): Change {
  if (!page.canvas) throw new Error("Page isn't open");
  let other = { marks: page.marks, ink: context2d(page.canvas).getImageData(rect.x, rect.y, rect.w, rect.h) };
  changeInk(page, marks, paint);

  return {
    bytes: other.ink.data.byteLength,
    async flip() {
      const now = { marks: page.marks, ink: (await openPage(page)).getImageData(rect.x, rect.y, rect.w, rect.h) };
      showPage(page);
      const { marks, ink } = other;
      changeInk(page, marks, (ctx) => ctx.putImageData(ink, rect.x, rect.y));
      other = now;
    },
  };
}

/** What a change of marks costs the undo history, roughly: it keeps lists, not pictures. */
const LIST_BYTES = 4096;

/**
 * Swap a page's marks for others, and draw the area they differ in again from
 * scratch. The page must be open and both lists loaded. Undoing draws again too,
 * so however big the marks are, nothing large is kept.
 * @param shortcut a quicker way to draw the area this first time, with the same result
 */
export function editMarks(
  page: Page,
  marks: readonly Mark[],
  area: Rect,
  shortcut?: (ctx: CanvasRenderingContext2D, rect: Rect) => void,
): Change {
  const rect = clip(area, WIDTH, HEIGHT);
  let other = marks;
  const redraw = (ctx: CanvasRenderingContext2D, rect: Rect): void => paintMarks(ctx, other, rect);
  const swap = (paint = redraw): void => {
    const now = page.marks;
    changeInk(page, other, (ctx) => {
      if (!rect) return;
      ctx.clearRect(rect.x, rect.y, rect.w, rect.h);
      paint(ctx, rect);
    });
    other = now;
  };
  swap(shortcut);
  return {
    bytes: LIST_BYTES,
    async flip() {
      await openPage(page);
      await loadMarks(other);
      showPage(page);
      swap();
    },
  };
}

/** Turn to a page, if it is in the movie, so an undo is never invisible. */
function showPage(page: Page): void {
  const index = state.pages.indexOf(page);
  if (index < 0 || index === state.current) return;
  state.current = index;
  emit("turn");
}

export function record(change: Change): void {
  history.push(change);
  emit("history");
}

/** Do something that takes a moment and spans pages, with drawing paused until it's done. */
export async function whileLocked(work: () => Promise<void>): Promise<void> {
  if (!ready()) return;
  state.locked = true;
  try {
    await work();
  } catch {
    emit("notice", "Oops, that didn't work. Try again!");
  } finally {
    state.locked = false;
    emit("history");
  }
}

export function undo(): Promise<void> {
  return whileLocked(async () => {
    if (await history.undo()) play("undo");
  });
}

export function redo(): Promise<void> {
  return whileLocked(async () => {
    if (await history.redo()) play("redo");
  });
}
