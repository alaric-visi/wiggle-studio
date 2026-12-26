import { FULL_PAGE, GHOST_ALPHAS, HEIGHT, WIDTH } from "../config.ts";
import { byId, context2d } from "../dom.ts";
import { on } from "../events.ts";
import { drawScene } from "../art/scenes.ts";
import { currentPage, state } from "../state.ts";
import type { Rect } from "../types.ts";
import { Layer } from "./layer.ts";

// The paper on screen is two canvases. The back one holds the scene and the
// ghosts, and rarely changes. The front one holds the drawing, and while a stroke
// is being drawn only the area around the brush is repainted.

const back = context2d(byId<HTMLCanvasElement>("paperBack"));
const front = context2d(byId<HTMLCanvasElement>("paper"));

/** The mark being drawn right now, not yet part of the page. */
export const live = new Layer(WIDTH, HEIGHT);

/** Shown instead of the page while something is being dragged. */
let preview: ((ctx: CanvasRenderingContext2D) => void) | null = null;

let paintedBack = "";
let framePending = false;

function paintBack(): void {
  const { pages, current, playing, ghost } = state;
  const ghosts = ghost && !playing
    ? GHOST_ALPHAS.map((alpha, i) => ({ alpha, page: pages[current - 1 - i] })).filter(({ page }) => page?.canvas)
    : [];
  const wanted = [currentPage().scene, ...ghosts.map(({ page }) => `${page.id}:${page.version}`)].join();
  if (wanted === paintedBack) return;
  paintedBack = wanted;
  drawScene(back, currentPage().scene, WIDTH, HEIGHT);
  for (const { alpha, page } of ghosts.reverse()) {
    back.globalAlpha = alpha;
    back.drawImage(page.canvas!, 0, 0);
  }
  back.globalAlpha = 1;
}

function paintFront(area: Rect): void {
  const { x, y, w, h } = area;
  const { canvas } = currentPage();
  front.clearRect(x, y, w, h);
  if (preview) {
    front.save();
    preview(front);
    front.restore();
    return;
  }
  if (canvas) front.drawImage(canvas, x, y, w, h, x, y, w, h);
  if (live.bounds) live.paintOnto(front, area);
}

/** Show everything afresh. */
export function repaint(): void {
  paintBack();
  live.takeFresh();
  paintFront(FULL_PAGE);
}

/** Show something else in place of the page's drawing, or null to go back to it. */
export function showPreview(paint: typeof preview): void {
  if (paint === preview) return;
  preview = paint;
  live.touch(FULL_PAGE);
  showLive();
}

/** The preview would look different now. */
export function updatePreview(): void {
  live.touch(FULL_PAGE);
  showLive();
}

/** Show what has changed on the live layer, at most once per screen refresh. */
export function showLive(): void {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    const area = live.takeFresh();
    if (area) paintFront(area);
  });
}

export function initView(): void {
  on("turn", repaint);
  on("pages", repaint);
  on("scene", repaint);
  on("playing", paintBack);
  on("ink", (page) => {
    if (page === currentPage()) repaint();
  });
}
