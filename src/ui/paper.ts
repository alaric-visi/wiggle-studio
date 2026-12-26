import { HEIGHT, ONION_ALPHA, PAPER_BORDER, WIDTH } from "../config";
import { byId, context2d } from "../dom";
import { currentFrame, state } from "../state";
import type { Point } from "../types";

export const paper = byId<HTMLCanvasElement>("paper");
const view = context2d(paper);
const stage = byId("stage");

/** Draw the current page, with the previous one ghosted behind it. */
export function render(): void {
  view.fillStyle = "#FFFFFF";
  view.fillRect(0, 0, WIDTH, HEIGHT);
  if (state.onion && !state.playing && state.current > 0) {
    view.globalAlpha = ONION_ALPHA;
    view.drawImage(state.frames[state.current - 1].canvas, 0, 0);
    view.globalAlpha = 1;
  }
  view.drawImage(currentFrame().canvas, 0, 0);
}

/** Convert a pointer position on screen to paper pixels. */
export function pointerPosition(e: PointerEvent): Point {
  const r = paper.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left - PAPER_BORDER) * WIDTH) / (r.width - PAPER_BORDER * 2),
    y: ((e.clientY - r.top - PAPER_BORDER) * HEIGHT) / (r.height - PAPER_BORDER * 2),
  };
}

/** Make the paper as big as its space allows, keeping its shape. */
export function fitPaper(): void {
  const r = stage.getBoundingClientRect();
  const scale = Math.min((r.width - 8) / WIDTH, (r.height - 14) / HEIGHT);
  paper.style.width = `${Math.max(120, WIDTH * scale)}px`;
  paper.style.height = `${Math.max(75, HEIGHT * scale)}px`;
}

export function initPaper(): void {
  new ResizeObserver(fitPaper).observe(stage);
}
