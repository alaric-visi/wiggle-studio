import { HEIGHT, WIDTH } from "./config";
import { context2d } from "./dom";
import type { Frame } from "./types";

/** A new page, blank or copied from an image. */
export function makeFrame(source?: CanvasImageSource | null): Frame {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = context2d(canvas, { willReadFrequently: true });
  if (source) ctx.drawImage(source, 0, 0);
  return { canvas, ctx, undo: [], thumb: null };
}

/** The page on solid white at the given size, ready to export. */
export function flatten(frame: Frame, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = context2d(canvas, { willReadFrequently: true });
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(frame.canvas, 0, 0, width, height);
  return canvas;
}
