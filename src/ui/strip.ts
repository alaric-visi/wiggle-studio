import { THUMB_HEIGHT, THUMB_WIDTH } from "../config";
import { all, byId, context2d } from "../dom";
import { currentFrame, state } from "../state";
import type { Frame } from "../types";

interface StripHandlers {
  onSelect(index: number): void;
  onAdd(): void;
}

const thumbs = byId("thumbs");
const deleteButton = byId<HTMLButtonElement>("delBtn");
const undoButton = byId<HTMLButtonElement>("undoBtn");
let handlers: StripHandlers | null = null;

export function initStrip(h: StripHandlers): void {
  handlers = h;
}

/** Rebuild every thumbnail. Needed when pages are added, removed or replaced. */
export function buildStrip(): void {
  thumbs.replaceChildren();
  state.frames.forEach((frame, i) => {
    const button = document.createElement("button");
    button.className = "thumb";
    button.classList.toggle("on", i === state.current);
    button.title = `Page ${i + 1}`;

    const canvas = document.createElement("canvas");
    canvas.width = THUMB_WIDTH;
    canvas.height = THUMB_HEIGHT;
    const number = document.createElement("b");
    number.textContent = String(i + 1);
    button.append(canvas, number);

    button.onclick = () => handlers?.onSelect(i);
    thumbs.append(button);
    frame.thumb = canvas;
    drawThumb(frame);
  });

  const add = document.createElement("button");
  add.className = "add-thumb";
  add.textContent = "+";
  add.title = "Add a blank page at the end";
  add.onclick = () => handlers?.onAdd();
  thumbs.append(add);
}

export function drawThumb(frame: Frame): void {
  if (!frame.thumb) return;
  const ctx = context2d(frame.thumb);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);
  ctx.drawImage(frame.canvas, 0, 0, THUMB_WIDTH, THUMB_HEIGHT);
}

/** Highlight the current page's thumbnail and scroll it into view. */
export function markThumb(): void {
  const items = all(".thumb", thumbs);
  items.forEach((el, i) => el.classList.toggle("on", i === state.current));
  const el = items[state.current];
  if (!el) return;
  const left = el.offsetLeft;
  const right = left + el.offsetWidth;
  if (left < thumbs.scrollLeft || right > thumbs.scrollLeft + thumbs.clientWidth) {
    thumbs.scrollLeft = left - 20;
  }
}

/** Grey out "Bin it" and "Undo" when they would do nothing. */
export function updateButtons(): void {
  deleteButton.disabled = state.frames.length < 2;
  undoButton.disabled = currentFrame().undo.length === 0;
}
