import { context2d, makeCanvas } from "../dom.ts";
import { EMPTY, GRIDS, WHITE } from "./config.ts";
import { boundsOf, colorAt } from "./piece.ts";
import { type PixelSceneId, scenePixels } from "./scenes.ts";
import type { GridSize, Patch, PixelPage } from "./types.ts";

export function makePage(scene: PixelSceneId | null = null, pieces: PixelPage["pieces"] = []): PixelPage {
  return { scene, pieces };
}

/** A page's drawing without its scene. */
export function inkOf({ pieces }: PixelPage, grid: GridSize): Patch {
  const { width, height } = GRIDS[grid];
  const pixels = new Int32Array(width * height).fill(EMPTY);
  for (const piece of pieces) {
    const { x, y, w, h } = boundsOf(piece);
    for (let row = Math.max(0, y); row < Math.min(height, y + h); row++) {
      for (let column = Math.max(0, x); column < Math.min(width, x + w); column++) {
        const color = colorAt(piece, { x: column, y: row });
        if (color !== EMPTY) pixels[row * width + column] = color;
      }
    }
  }
  return { pixels, width, height };
}

/** The page as it looks: the drawing, over its scene, over white. */
export function flatten(page: PixelPage, grid: GridSize): Patch {
  const { pixels, width, height } = inkOf(page, grid);
  const behind = page.scene ? scenePixels(page.scene, width, height) : null;
  return { width, height, pixels: pixels.map((color, i) => (color !== EMPTY ? color : behind ? behind[i] : WHITE)) };
}

/** A canvas with one pixel per square. Empty squares are see-through. */
export function toCanvas({ pixels, width, height }: Patch): HTMLCanvasElement {
  const ctx = makeCanvas(width, height);
  const image = ctx.createImageData(width, height);
  pixels.forEach((color, i) => {
    if (color === EMPTY) return;
    image.data[i * 4] = color >> 16;
    image.data[i * 4 + 1] = (color >> 8) & 255;
    image.data[i * 4 + 2] = color & 255;
    image.data[i * 4 + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

/** Fill a canvas with a picture made of squares, keeping their edges crisp and their shape. */
export function drawPatch(ctx: CanvasRenderingContext2D, patch: Patch): void {
  const { width, height } = ctx.canvas;
  const scale = Math.min(width / patch.width, height / patch.height);
  const [w, h] = [patch.width * scale, patch.height * scale];
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(toCanvas(patch), (width - w) / 2, (height - h) / 2, w, h);
}

/** Pages are never changed in place, so each only has to be drawn once. */
const thumbs = new WeakMap<PixelPage, HTMLCanvasElement>();

/** A small picture of a page, one pixel per square. */
function thumbOf(page: PixelPage, grid: GridSize): HTMLCanvasElement {
  let thumb = thumbs.get(page);
  if (!thumb) thumbs.set(page, (thumb = toCanvas(flatten(page, grid))));
  return thumb;
}

/** Show a page's thumbnail on a canvas of its own, as a page can be in the movie twice. */
export function drawThumb(canvas: HTMLCanvasElement, page: PixelPage, grid: GridSize): void {
  const thumb = thumbOf(page, grid);
  canvas.width = thumb.width;
  canvas.height = thumb.height;
  context2d(canvas).drawImage(thumb, 0, 0);
}
