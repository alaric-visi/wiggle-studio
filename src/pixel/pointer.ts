import { play } from "../sound.ts";
import { rainbow } from "./color.ts";
import { changePage } from "./movie.ts";
import { flatten } from "./page.ts";
import { boxCells, brushCells, cellsBetween, matchingCells } from "./painting.ts";
import { erased, type PaintedCell, pickPiece, pieceFrom, withLine } from "./piece.ts";
import { ready, stop } from "./playback.ts";
import { deselect, dragSelected, isInFrame, isSelected, placeSticker, recolorSelected, select } from "./selection.ts";
import { currentPage, emit, on, pixel } from "./state.ts";
import type { Cell, Piece, PixelTool } from "./types.ts";
import { cellAt, isOnPage, panBy, paper, screenCell, setPointer, zoomAt } from "./view.ts";

/** Something being done with one finger. `move` is told about the first square too. */
interface Gesture {
  move(at: Cell): void;
  end?(at: Cell): void;
}

/** How far off a finger can be, in screen pixels. */
const SLOP = 14;

// ---------- What each tool does ----------

/** Show the page with these pieces, without changing it yet. */
function showDraft(pieces: readonly Piece[]): void {
  pixel.draft = { ...currentPage(), pieces };
  emit("view");
}

/** Make what is showing part of the movie. */
function keepDraft(): void {
  const { draft } = pixel;
  const { pieces } = currentPage();
  if (draft && (draft.pieces.length !== pieces.length || draft.pieces.some((piece, i) => piece !== pieces[i]))) changePage(draft);
}

/** Collects the squares a brush goes over, without gaps. */
function follow(start: Cell, paint: (squares: Cell[]) => void): Gesture {
  let last = start;
  return {
    move(at) {
      paint(brushCells(cellsBetween(last, at), pixel.size + 1).filter(isOnPage));
      last = at;
    },
    end: keepDraft,
  };
}

let hue = 0;

function draw(start: Cell): Gesture {
  const { pieces } = currentPage();
  const painted = new Map<string, PaintedCell>();
  return follow(start, (squares) => {
    if (pixel.brush === "rainbow") hue = (hue + 12) % 360;
    const color = pixel.brush === "rainbow" ? rainbow(hue) : pixel.color;
    for (const { x, y } of squares) painted.set(`${x} ${y}`, { x, y, color });
    const line = pieceFrom("line", painted.values());
    if (line) showDraft(withLine(pieces, line));
  });
}

function erase(start: Cell): Gesture {
  let { pieces } = currentPage();
  return follow(start, (squares) => {
    pieces = pieces.map((piece) => erased(piece, squares)).filter((piece) => piece !== null);
    showDraft(pieces);
  });
}

function fill(): Gesture {
  return {
    move() {},
    end(at) {
      if (!isOnPage(at)) return;
      const cells = matchingCells(flatten(currentPage(), pixel.movie.grid), at);
      const piece = pieceFrom("fill", cells.map((cell) => ({ ...cell, color: pixel.color })))!;
      changePage({ pieces: [...currentPage().pieces, piece] });
      play("fill");
    },
  };
}

const pickAt = (at: Cell, wanted: (piece: Piece) => boolean = () => true): Piece | null =>
  pickPiece(currentPage().pieces.filter(wanted), at, Math.round(SLOP / screenCell()));

/** Pick up what is under the finger, ready to drag. Null if there is nothing. */
function pickUp(at: Cell, wanted?: (piece: Piece) => boolean): Gesture | null {
  const piece = pickAt(at, wanted);
  if (piece && !isSelected(piece)) {
    select(piece);
    play("tap");
  }
  return piece || isInFrame(at) ? dragSelected(at) : null;
}

/** Slide the whole drawing. */
function slide(start: Cell): Gesture {
  const { pieces } = currentPage();
  deselect();
  return {
    move(at) {
      const [dx, dy] = [at.x - start.x, at.y - start.y];
      showDraft(dx || dy ? pieces.map((piece) => ({ ...piece, x: piece.x + dx, y: piece.y + dy })) : pieces);
    },
    end: keepDraft,
  };
}

/** A drag draws a shape. A tap on one that is there already picks it up. */
function shape(start: Cell): Gesture {
  const isShape = (piece: Piece): boolean => piece.kind === "shape";
  const under = pickAt(start, isShape);
  if ((under && isSelected(under)) || (!under && isInFrame(start))) return dragSelected(start);
  deselect();
  let dragged = false;
  return {
    move(at) {
      dragged ||= at.x !== start.x || at.y !== start.y;
      if (under && !dragged) return;
      const path = pixel.shape === "line" ? cellsBetween(start, at) : boxCells(start, at);
      const cells = brushCells(path, pixel.size + 1).filter(isOnPage);
      const piece = pieceFrom("shape", cells.map((cell) => ({ ...cell, color: pixel.color })));
      const { pieces } = currentPage();
      showDraft(piece ? [...pieces, piece] : pieces);
    },
    end() {
      if (under && !dragged) {
        select(under);
        play("tap");
      } else keepDraft();
    },
  };
}

/** Pick a color up off the paper. */
function pickColor(): Gesture {
  return {
    move(at) {
      if (!isOnPage(at)) return;
      const { pixels, width } = flatten(currentPage(), pixel.movie.grid);
      pixel.color = pixels[at.y * width + at.x];
      emit("tool");
    },
    end() {
      pixel.picking = false;
      if (pixel.tool === "draw") pixel.brush = "pencil";
      recolorSelected();
      emit("tool");
      play("tap");
    },
  };
}

const TOOLS: Partial<Record<PixelTool, (start: Cell) => Gesture>> = {
  move: (start) => pickUp(start) ?? slide(start),
  sticker: (start) => pickUp(start, ({ kind }) => kind === "sticker") ?? { move() {}, end: placeSticker },
  draw,
  shape,
  fill,
  eraser: erase,
};

// ---------- Fingers ----------

/** What is being done, with which pointer. */
let active: { id: number; gesture: Gesture; last: Cell } | null = null;

/** Fingers and buttons currently down, by pointer id. */
const touches = new Map<number, { x: number; y: number }>();
/** After a pinch, ignore the remaining finger until every finger lifts. */
let pinching = false;

function finish(): void {
  if (!active) return;
  const { gesture, last } = active;
  active = null;
  gesture.end?.(last);
  pixel.draft = null;
  emit("view");
}

function cancel(): void {
  if (!active) return;
  active = null;
  pixel.draft = null;
  setPointer(null);
  emit("view");
}

function onDown(e: PointerEvent): void {
  stop();
  try {
    paper.setPointerCapture(e.pointerId);
  } catch {
    // The pointer has already gone; drawing still works while it's over the paper.
  }
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size > 1) {
    cancel();
    pinching = true;
    return;
  }
  if (pinching || e.button !== 0) return;
  const start = cellAt(e);
  const gesture = pixel.picking ? pickColor() : TOOLS[pixel.tool]?.(start);
  if (!gesture) return;
  active = { id: e.pointerId, gesture, last: start };
  setPointer(start);
  gesture.move(start);
}

function onMove(e: PointerEvent): void {
  const previous = touches.get(e.pointerId);
  if (previous) {
    if (pinching) pinch(e, previous);
    else if (!active && e.buttons & 6) panBy(previous.x - e.clientX, previous.y - e.clientY); // right or middle button
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  if (pinching) return;
  const cell = cellAt(e);
  if (active?.id !== e.pointerId) {
    setPointer(isOnPage(cell) && e.pointerType === "mouse" ? cell : null);
    return;
  }
  // If the button was let go somewhere we didn't hear about (outside the window), stop.
  if (e.buttons === 0) {
    finish();
    return;
  }
  // Tools join up the squares between moves, so in-between positions aren't needed.
  if (cell.x === active.last.x && cell.y === active.last.y) return;
  active.last = cell;
  setPointer(cell);
  active.gesture.move(cell);
}

/** Two fingers slide the view and zoom it. */
function pinch(e: PointerEvent, previous: { x: number; y: number }): void {
  const other = [...touches].find(([id]) => id !== e.pointerId)?.[1];
  if (!other) return;
  const before = Math.hypot(previous.x - other.x, previous.y - other.y);
  const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
  // Each finger reports on its own, so each moves the middle by half its distance.
  panBy((previous.x - e.clientX) / 2, (previous.y - e.clientY) / 2);
  if (before > 10 && after > 10) zoomAt(after / before, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
}

function onUp(e: PointerEvent): void {
  touches.delete(e.pointerId);
  if (active?.id === e.pointerId) finish();
  if (!touches.size) pinching = false;
  if (e.pointerType !== "mouse") setPointer(null);
}

function onWheel(e: WheelEvent): void {
  e.preventDefault();
  if (active) return;
  if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  else if (e.shiftKey && !e.deltaX) panBy(e.deltaY, 0);
  else panBy(e.deltaX, e.deltaY);
}

export function initPointer(): void {
  paper.addEventListener("pointerdown", onDown);
  paper.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  paper.addEventListener("pointerleave", () => { if (!active) setPointer(null); });
  paper.addEventListener("contextmenu", (e) => e.preventDefault());
  paper.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("blur", () => {
    finish();
    touches.clear();
    pinching = false;
  });
  on("settle", finish);
  window.addEventListener("pagehide", ready);
}
