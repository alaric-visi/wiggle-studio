import { all, byId } from "../dom.ts";
import { play } from "../sound.ts";
import { GRIDS } from "./config.ts";
import { changePage } from "./movie.ts";
import { boundsOf, centered, flipped, isInside, middleOf, recolored, resized, stickerPiece, turned } from "./piece.ts";
import { currentPage, emit, on, pixel } from "./state.ts";
import { STICKERS } from "./stickers.ts";
import type { Cell, Piece } from "./types.ts";
import { isOnPage, onPaper } from "./view.ts";

// Anything on a page can be picked up again: tap it, then drag it, or use the
// buttons around it.

const el = byId("pxFloating");

interface Selected {
  piece: Piece;
  /** Just picked in the tray and not touched yet, so choosing another replaces it. */
  fresh: boolean;
}

let selected: Selected | null = null;

function showFrame(piece = selected?.piece): void {
  const shown = selected && piece ? onPaper(boundsOf(piece)) : null;
  el.hidden = !shown || pixel.playing;
  if (!shown) return;
  el.style.left = `${(shown.x + shown.w / 2) * 100}%`;
  el.style.top = `${(shown.y + shown.h / 2) * 100}%`;
  el.style.width = `${shown.w * 100}%`;
  el.style.height = `${shown.h * 100}%`;
}

export function select(piece: Piece, fresh = false): void {
  selected = { piece, fresh };
  showFrame();
  // Show its color in the tray, so that picking another there changes it.
  if (piece.color !== null && piece.color !== pixel.color) {
    pixel.color = piece.color;
    emit("tool");
  }
}

export function deselect(): void {
  selected = null;
  showFrame();
}

/** Change what is picked up, or take it off the page with null. */
function change(next: Piece | null): void {
  if (!selected) return;
  const { piece } = selected;
  if (next) selected = { piece: next, fresh: false };
  else selected = null;
  changePage({ pieces: currentPage().pieces.flatMap((p) => (p !== piece ? [p] : next ? [next] : [])) });
}

// ---------- Dragging ----------

export const isSelected = (piece: Piece): boolean => selected?.piece === piece;

/** Whether a square is inside the frame around what is picked up. */
export const isInFrame = (at: Cell): boolean => selected !== null && isInside(boundsOf(selected.piece), at);

/** Keep its middle on the page, so it can't get lost. */
function movedBy(piece: Piece, dx: number, dy: number): Piece {
  const { width, height } = GRIDS[pixel.movie.grid];
  const { x, y } = middleOf(piece);
  return centered(piece, { x: Math.max(0, Math.min(width - 1, x + dx)), y: Math.max(0, Math.min(height - 1, y + dy)) });
}

/** Drag what is picked up. */
export function dragSelected(start: Cell): { move(at: Cell): void; end(): void } {
  const { piece } = selected!;
  let moved = piece;
  return {
    move(at) {
      moved = movedBy(piece, at.x - start.x, at.y - start.y);
      const page = currentPage();
      pixel.draft = { ...page, pieces: page.pieces.map((p) => (p === piece ? moved : p)) };
      emit("view");
      showFrame(moved);
    },
    end() {
      if (moved.x !== piece.x || moved.y !== piece.y) change(moved);
    },
  };
}

// ---------- Stickers ----------

const chosenSticker = (at: Cell): Piece => stickerPiece(STICKERS.find(({ name }) => name === pixel.sticker)!, at, pixel.size + 1);

function addSticker(at: Cell, fresh: boolean): void {
  const piece = chosenSticker(at);
  changePage({ pieces: [...currentPage().pieces, piece] });
  select(piece, fresh);
}

/** A sticker was picked in the tray: put it in the middle of the page, ready to drag. */
export function chooseSticker(): void {
  if (selected?.fresh) {
    change(chosenSticker(middleOf(selected.piece)));
    selected.fresh = true;
    return;
  }
  const { width, height } = GRIDS[pixel.movie.grid];
  addSticker({ x: width / 2, y: height / 2 }, true);
}

/** Tapping the paper moves a sticker that has only just appeared, or adds another. */
export function placeSticker(at: Cell): void {
  if (!isOnPage(at)) return;
  if (selected?.fresh) change(centered(selected.piece, at));
  else addSticker(at, false);
  play("sticker");
}

// ---------- Changing it from the tray and the buttons ----------

export function recolorSelected(): void {
  if (!selected || selected.piece.color === null || selected.piece.color === pixel.color) return;
  change(recolored(selected.piece, pixel.color));
}

export function resizeSelected(): void {
  if (!selected || selected.piece.scale === pixel.size + 1) return;
  const { fresh } = selected;
  change(resized(selected.piece, pixel.size + 1));
  selected.fresh = fresh;
}

function remove(): void {
  if (!selected) return;
  change(null);
  play("bin");
}

const BUTTONS: Record<string, () => void> = {
  bin: remove,
  flip() {
    if (selected) change(flipped(selected.piece));
    play("tap");
  },
  turn() {
    if (selected) change(turned(selected.piece));
    play("tap");
  },
  stick() {
    deselect();
    play("sticker");
  },
};

/** Keys for what is picked up. */
export function onSelectionKey(e: KeyboardEvent): void {
  if (!selected) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    remove();
  } else if (e.key === "Escape") deselect();
}

export function initSelection(): void {
  for (const button of all("[data-do]", el)) button.onclick = BUTTONS[button.dataset.do!];
  on("settle", deselect);
  on("movie", showFrame);
  on("view", () => { if (!pixel.draft) showFrame(); });
}
