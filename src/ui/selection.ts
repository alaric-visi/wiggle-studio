import { HEIGHT, WIDTH } from "../config.ts";
import { all, byId } from "../dom.ts";
import { type PaperTool, paperTools } from "../drawing/paper-tools.ts";
import { toPaper } from "../drawing/pointer.ts";
import { updatePreview } from "../drawing/view.ts";
import { emit, on } from "../events.ts";
import { type Drag, moving, turning } from "../marks/drags.ts";
import { colorOf, stickerMark } from "../marks/kinds.ts";
import { boundsOf, type Look, type Mark, matrixOf } from "../marks/mark.ts";
import { pick } from "../marks/pick.ts";
import { apply, invert, type Placement } from "../marks/placement.ts";
import { loadMarks } from "../marks/render.ts";
import { editMarks, record } from "../movie/edit.ts";
import { animateMark, type MoveId } from "../movie/magic.ts";
import { ready } from "../movie/playback.ts";
import { union } from "../rect.ts";
import { play } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import type { Page, Point } from "../types.ts";
import { isDialogOpen } from "./keys.ts";
import { dropLayers, isDragging, paintFromLayers, showDragging, stopDragging } from "./lift.ts";

// Anything on a page can be picked up again: tap it, then drag it, or use the
// buttons around it. Every change goes onto the page as soon as the finger lifts.

const STICKER_SIZES = [140, 260, 440] as const;
/** A finger that moves less than this is tapping, not dragging. */
const TAP = 10;

const el = byId("floating");

interface Selected {
  page: Page;
  mark: Mark;
  /** Where it is being dragged to. The same as the mark's own place in between drags. */
  at: Placement;
  /** Just picked in the tray and not touched yet, so choosing another replaces it. */
  fresh: boolean;
  loaded: boolean;
  loading: Promise<void>;
}

let selected: Selected | null = null;

// ---------- Selecting ----------

function showFrame(): void {
  el.hidden = !selected;
  if (!selected) return;
  const { at, mark: { box } } = selected;
  const scale = at.size / Math.max(box.w, box.h);
  el.style.left = `${(at.x / WIDTH) * 100}%`;
  el.style.top = `${(at.y / HEIGHT) * 100}%`;
  el.style.width = `${((box.w * scale) / WIDTH) * 100}%`;
  el.style.height = `${((box.h * scale) / HEIGHT) * 100}%`;
  el.style.rotate = `${at.angle}rad`;
}

function select(mark: Mark, fresh = false): void {
  deselect();
  const page = currentPage();
  const now: Selected = {
    page, mark, at: mark.at, fresh, loaded: false,
    loading: loadMarks(page.marks).then(() => { now.loaded = true; }),
  };
  now.loading.catch(() => { if (selected === now) deselect(); });
  selected = now;
  showFrame();
  // Show its color in the tray, so that picking another there changes it.
  const color = colorOf(mark.look);
  if (color && color !== state.color) {
    state.color = color;
    emit("tool");
  }
}

function deselect(): void {
  if (!selected) return;
  putDown();
  recolor();
  letGo();
}

function letGo(): void {
  dropLayers();
  selected = null;
  showFrame();
}

/** Do something to the selection once everything on its page is ready to be drawn again. */
function whenLoaded(work: (s: Selected) => void): void {
  const s = selected;
  if (!s) return;
  if (s.loaded) work(s);
  else void s.loading.then(() => { if (selected === s) work(s); }, () => {});
}

/** Change the selected mark, or take it off the page with null. */
function change(s: Selected, next: Mark | null): void {
  const { page, mark } = s;
  const place = page.marks.indexOf(mark);
  const marks = page.marks.flatMap((m) => (m !== mark ? [m] : next ? [next] : []));
  const area = next ? union(boundsOf(mark), boundsOf(next)) : boundsOf(mark);
  record(editMarks(page, marks, area, paintFromLayers(marks.slice(place))));
  if (next) Object.assign(s, { mark: next, at: next.at });
}

// ---------- Dragging ----------

/** Leave the mark where it has been dragged to. */
function putDown(): void {
  if (!selected) return;
  const s = selected;
  stopDragging();
  if (s.at === s.mark.at) return;
  if (s.loaded) change(s, { ...s.mark, at: s.at });
  else s.at = s.mark.at;
}

function dragTo(drag: Drag, p: Point): void {
  whenLoaded((s) => {
    s.fresh = false;
    s.at = drag(p);
    showFrame();
    showDragging(s.page, s.mark, () => s.at);
    updatePreview();
  });
}

function onTurn(e: PointerEvent): void {
  if (!selected || state.locked) return;
  e.preventDefault();
  const handle = e.currentTarget as HTMLElement;
  const drag = turning(toPaper(e), selected.at);
  const stop = new AbortController();
  const mine = (work: (event: PointerEvent) => void) => (event: PointerEvent): void => { if (event.pointerId === e.pointerId) work(event); };
  const finish = mine(() => {
    stop.abort();
    putDown();
  });
  handle.setPointerCapture(e.pointerId);
  handle.addEventListener("pointermove", mine((event) => dragTo(drag, toPaper(event))), stop);
  handle.addEventListener("pointerup", finish, stop);
  handle.addEventListener("pointercancel", finish, stop);
}

// ---------- Picking things up from the paper ----------

function isInFrame(p: Point): boolean {
  if (!selected) return false;
  const { box } = selected.mark;
  const { x, y } = apply(invert(matrixOf(selected.mark)), p);
  return x >= box.x && y >= box.y && x <= box.x + box.w && y <= box.y + box.h;
}

interface Picking {
  wanted(mark: Mark): boolean;
  /** What to do when there is nothing to pick up. */
  otherwise: PaperTool;
  /** Dragging from something that isn't picked up yet uses the tool, so that shapes can go on top of shapes. */
  dragUsesTool?: boolean;
}

/** A tool that picks up what it touches first. */
function pickingTool({ wanted, otherwise, dragUsesTool }: Picking): PaperTool {
  let start: Point = { x: 0, y: 0 };
  let drag: Drag | null = null;
  let using = false;
  /** Touched but not picked up yet: it depends on whether this is a tap or a drag. */
  let waiting: { mark: Mark; page: Page } | null = null;

  return {
    ...otherwise,
    down(p, page) {
      start = p;
      drag = waiting = null;
      using = false;
      const hit = pick(page, p, wanted);
      if (selected && (hit === selected.mark || (!hit && isInFrame(p)))) {
        drag = moving(p, selected.at);
      } else if (hit && dragUsesTool) {
        deselect();
        waiting = { mark: hit, page };
      } else if (hit) {
        select(hit);
        play("tap");
        drag = moving(p, selected!.at);
      } else {
        if (!selected?.fresh) deselect();
        using = true;
        otherwise.down(p, page);
      }
    },
    move(p) {
      const isDrag = Math.hypot(p.x - start.x, p.y - start.y) > TAP;
      if (waiting && isDrag) {
        using = true;
        otherwise.down({ ...p, ...start }, waiting.page);
        waiting = null;
      }
      if (using) otherwise.move?.(p);
      else if (drag && (isDrag || isDragging())) dragTo(drag, p);
    },
    up(p) {
      if (using) otherwise.up?.(p);
      else if (waiting) {
        select(waiting.mark);
        play("tap");
      } else if (drag) putDown();
      drag = waiting = null;
      using = false;
    },
  };
}

// ---------- Stickers ----------

/** Put the chosen sticker on the page, picked up. */
async function addSticker(p: Point, fresh: boolean): Promise<void> {
  const { sticker: id, color } = state;
  const page = currentPage();
  const mark = stickerMark({ kind: "sticker", id, color }, p, STICKER_SIZES[state.size]);
  await loadMarks([...page.marks, mark]);
  // The child may have moved on while the picture loaded.
  if (state.tool !== "sticker" || state.sticker !== id || page !== currentPage() || !page.canvas || state.locked) return;
  deselect();
  record(editMarks(page, [...page.marks, mark], boundsOf(mark)));
  select(mark, fresh);
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ scale: 0.6 }, { scale: 1.08 }, { scale: 1 }], { duration: 220, easing: "ease-out" });
}

/** A sticker was picked in the tray: put it in the middle of the paper, ready to drag. */
export async function chooseSticker(): Promise<void> {
  const trying = selected?.fresh ? selected : null;
  if (!trying) {
    if (ready()) await addSticker({ x: WIDTH / 2, y: HEIGHT / 2 }, true);
    return;
  }
  // Only trying them out, so swap the last one for this.
  const { sticker: id, color } = state;
  await loadMarks([...trying.page.marks, stickerMark({ kind: "sticker", id, color }, trying.at, 1)]);
  if (selected === trying && state.sticker === id) change(trying, { ...trying.mark, look: { kind: "sticker", id, color } });
}

/** Tapping the paper moves a sticker that has only just appeared, or adds another. */
const stickerTool: PaperTool = {
  down({ x, y }) {
    if (selected?.fresh) {
      whenLoaded((s) => {
        change(s, { ...s.mark, at: { ...s.at, x, y } });
        s.fresh = false;
        showFrame();
      });
    } else {
      void addSticker({ x, y }, false);
    }
    play("sticker");
  },
};

// ---------- Changing it from the tray and the buttons ----------

/** Send the selected mark bouncing, spinning and so on across the next pages. */
export function moveSelected(move: MoveId): void {
  if (!selected) {
    emit("notice", "Tap something first, then make it move!");
    return;
  }
  putDown();
  void animateMark(selected.mark, move);
}

function remove(): void {
  whenLoaded((s) => {
    change(s, null);
    letGo();
    play("bin");
  });
}

const BUTTONS: Record<string, () => void> = {
  bin: remove,
  flip: () => whenLoaded((s) => {
    change(s, { ...s.mark, at: { ...s.at, flipped: !s.at.flipped } });
    showFrame();
    play("tap");
  }),
  stick() {
    deselect();
    play("sticker");
  },
};

/** The color picker sends a stream of colors. Wait for it to pause, so that undo isn't filled with them. */
const COLOR_PAUSE = 120;
let colorTimer: number | undefined;

function followColor(): void {
  clearTimeout(colorTimer);
  colorTimer = window.setTimeout(recolor, COLOR_PAUSE);
}

/** Give the selected mark the color chosen in the tray, if it isn't already. */
function recolor(): void {
  const { color } = state;
  const now = selected && colorOf(selected.mark.look);
  if (now && now !== color) whenLoaded((s) => change(s, { ...s.mark, look: { ...s.mark.look, color } as Look }));
}

let size = state.size;

function followSize(): void {
  if (size !== state.size && selected?.mark.look.kind === "sticker") {
    whenLoaded((s) => {
      change(s, { ...s.mark, at: { ...s.at, size: STICKER_SIZES[state.size] } });
      showFrame();
    });
  }
  size = state.size;
}

function onKey(e: KeyboardEvent): void {
  if (!selected || state.locked || e.target instanceof HTMLInputElement || isDialogOpen()) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    remove();
  } else if (e.key === "Escape") deselect();
}

export function initSelection(): void {
  paperTools.move = pickingTool({ wanted: () => true, otherwise: { down() {} } });
  paperTools.sticker = pickingTool({ wanted: ({ look }) => look.kind === "sticker", otherwise: stickerTool });
  paperTools.shape = pickingTool({ wanted: ({ look }) => look.kind === "shape", otherwise: paperTools.shape!, dragUsesTool: true });
  for (const button of all("button[data-do]", el)) button.onclick = BUTTONS[button.dataset.do!];
  el.querySelector<HTMLElement>('[data-do="turn"]')!.addEventListener("pointerdown", onTurn);
  document.addEventListener("keydown", onKey);
  on("tool", followColor);
  on("tool", followSize);
  on("settle", deselect);
}
