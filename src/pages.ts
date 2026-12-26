import { HEIGHT, MAX_UNDO, WIDTH } from "./config";
import { makeFrame } from "./frame";
import { stop } from "./playback";
import { blip } from "./sound";
import { currentFrame, state } from "./state";
import { scheduleSave } from "./storage";
import type { Frame } from "./types";
import { render } from "./ui/paper";
import { buildStrip, drawThumb, markThumb, updateButtons } from "./ui/strip";

/** Turn to a page. Pass rebuild when the list of pages has changed. */
export function goTo(index: number, rebuild = false): void {
  state.current = Math.max(0, Math.min(state.frames.length - 1, index));
  if (rebuild) buildStrip();
  else markThumb();
  render();
  updateButtons();
}

/** Replace the whole movie and show its first page. */
export function setMovie(frames: Frame[]): void {
  state.frames = frames;
  goTo(0, true);
}

export function selectPage(index: number): void {
  stop();
  goTo(index);
  blip(660, 0.05);
}

function insertPage(index: number, frame: Frame, note: number): void {
  state.frames.splice(index, 0, frame);
  goTo(index, true);
  blip(note, 0.1, "triangle");
  scheduleSave();
}

export function addPageAtEnd(): void {
  stop();
  insertPage(state.frames.length, makeFrame(), 440);
}

export function addPage(): void {
  stop();
  insertPage(state.current + 1, makeFrame(), 440);
}

export function duplicatePage(): void {
  stop();
  insertPage(state.current + 1, makeFrame(currentFrame().canvas), 560);
}

export function deletePage(): void {
  if (state.frames.length < 2) return;
  stop();
  state.frames.splice(state.current, 1);
  goTo(state.current, true);
  blip(180, 0.18, "triangle");
  scheduleSave();
}

export function wipePage(): void {
  stop();
  pushUndo();
  currentFrame().ctx.clearRect(0, 0, WIDTH, HEIGHT);
  commitPage();
  blip(220, 0.2, "sawtooth", 0.05);
}

export function startFresh(): void {
  setMovie([makeFrame()]);
  scheduleSave();
  blip(660, 0.15, "triangle");
}

/** Remember the page as it is now. Call before changing it. */
export function pushUndo(): void {
  const { undo, ctx } = currentFrame();
  undo.push(ctx.getImageData(0, 0, WIDTH, HEIGHT));
  if (undo.length > MAX_UNDO) undo.shift();
  updateButtons();
}

export function undo(): void {
  const frame = currentFrame();
  const snapshot = frame.undo.pop();
  if (!snapshot) return;
  frame.ctx.putImageData(snapshot, 0, 0);
  commitPage();
  updateButtons();
  blip(300, 0.08, "triangle");
}

/** Show and save a finished change to the current page. */
export function commitPage(): void {
  render();
  drawThumb(currentFrame());
  scheduleSave();
}
