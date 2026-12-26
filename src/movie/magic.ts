import { FULL_PAGE, WIDTH } from "../config.ts";
import { emit } from "../events.ts";
import { boundsOf, type Mark } from "../marks/mark.ts";
import type { Placement } from "../marks/placement.ts";
import { loadMarks } from "../marks/render.ts";
import { wobble } from "../marks/wobble.ts";
import { play as playSound } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import type { Page, Rect } from "../types.ts";
import { changeInk, editMarks, record, whileLocked } from "./edit.ts";
import { type Change, together } from "./history.ts";
import { copyPage, makePage, openBlank, openPage } from "./page.ts";
import { hasRoom, rearrange, turnTo, withPages } from "./pages.ts";
import { play } from "./playback.ts";

// One-tap animation: the app draws the in-between pages.

// ---------- Wiggle it ----------

const WIGGLE_COPIES = 2;
/** Follow this page with wobbly copies of itself, so that it shimmers when played. */
export function wigglePage(): Promise<void> {
  return whileLocked(async () => {
    if (!hasRoom(WIGGLE_COPIES)) return;
    const page = currentPage();
    const { x, y, w, h } = FULL_PAGE;
    const drawing = (await openPage(page)).getImageData(x, y, w, h);
    if (!new Uint32Array(drawing.data.buffer).some((pixel) => pixel !== 0)) {
      emit("notice", "Draw something first, then wiggle it!");
      return;
    }
    const copies: Page[] = [];
    for (let i = 0; i < WIGGLE_COPIES; i++) {
      const seed = Math.floor(Math.random() * 2 ** 32);
      const marks = page.marks.map((mark) => ({ ...mark, wobbles: [...mark.wobbles, seed] }));
      const copy = makePage(page.scene);
      openBlank(copy);
      changeInk(copy, marks, (ctx) => ctx.putImageData(wobble(drawing, FULL_PAGE, seed), 0, 0));
      copies.push(copy);
    }
    record(rearrange(withPages(state.current + 1, copies), state.current));
    playSound("magic");
    play();
  });
}

// ---------- Make it move ----------

const MOVE_PAGES = 12;

export interface Move {
  label: string;
  /** Where the sticker is at a time from 0 to 1. */
  at(p: Placement, t: number): Placement;
  /** A dot for the picture on the button, which is 88 × 72: x, y, and its radius if that matters. */
  trail(t: number): [x: number, y: number, radius?: number];
}

const wave = (t: number, waves = 1): number => Math.sin(t * Math.PI * 2 * waves);

export const MOVES = {
  bounce: {
    label: "Bounce",
    at: (p, t) => ({ ...p, y: p.y - Math.abs(wave(t)) * 220 }),
    trail: (t) => [12 + t * 64, 58 - Math.abs(wave(t)) * 42],
  },
  spin: {
    label: "Spin",
    at: (p, t) => ({ ...p, angle: p.angle + t * Math.PI * 2 }),
    trail: (t) => [44 + Math.cos(t * 5.4 - 1.5) * 25, 36 + Math.sin(t * 5.4 - 1.5) * 25],
  },
  zoom: {
    label: "Zoom",
    at(p, t) {
      // Off one side of the paper and back in from the other.
      const span = WIDTH + p.size * 1.4;
      const travelled = p.x + p.size * 0.7 + (p.flipped ? -t : t) * span;
      return { ...p, x: ((travelled + span) % span) - p.size * 0.7, y: p.y + wave(t, 2) * 14 };
    },
    trail: (t) => [8 + t * 68, 36],
  },
  dance: {
    label: "Dance",
    at: (p, t) => ({ ...p, x: p.x + wave(t) * 70, angle: p.angle + wave(t, 2) * 0.35 }),
    trail: (t) => [44 + wave(t) * 28, 12 + t * 48],
  },
  grow: {
    label: "Grow",
    at: (p, t) => ({ ...p, size: p.size * (1.6 + 0.6 * wave(t - 0.25)) }),
    trail: (t) => [44, 36, 32 - t * 24],
  },
} as const satisfies Record<string, Move>;

export type MoveId = keyof typeof MOVES;

/**
 * Send a mark on its way across this page and the ones after it. If the movie is
 * too short, its last page is copied to make room for the whole move.
 */
export function animateMark(mark: Mark, move: MoveId): Promise<void> {
  return whileLocked(async () => {
    const missing = Math.max(0, state.current + MOVE_PAGES - state.pages.length);
    if (missing && !hasRoom(missing)) return;
    const first = state.current;
    const changes: Change[] = [];
    const change = async (page: Page, marks: readonly Mark[], area: Rect): Promise<Change> => {
      await openPage(page);
      await loadMarks(marks);
      return editMarks(page, marks, area);
    };

    // Take it off first, so that copies of this page don't have it standing still.
    const page = state.pages[first];
    changes.push(await change(page, page.marks.filter((m) => m !== mark), boundsOf(mark)));
    if (missing) {
      const last = state.pages[state.pages.length - 1];
      const copies: Page[] = [];
      for (let i = 0; i < missing; i++) copies.push(await copyPage(last));
      changes.push(rearrange(withPages(state.pages.length, copies), first));
    }
    for (let i = 0; i < MOVE_PAGES; i++) {
      const page = state.pages[first + i];
      const moved = { ...mark, at: MOVES[move].at(mark.at, i / MOVE_PAGES) };
      const done = await change(page, [...page.marks, moved], boundsOf(moved));
      // Undo takes the added pages away whole, so only the older ones need their own changes.
      if (i < MOVE_PAGES - missing) changes.push(done);
    }
    record(together(changes));
    await turnTo(first);
    playSound("magic");
    play();
  });
}
