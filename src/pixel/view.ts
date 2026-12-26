import { GHOST_ALPHAS } from "../config.ts";
import { byId, context2d } from "../dom.ts";
import type { Rect } from "../types.ts";
import { GRIDS, MAX_ZOOM, MIN_GRID_CELL } from "./config.ts";
import { flatten, inkOf, makePage, toCanvas } from "./page.ts";
import { brushStart } from "./painting.ts";
import { currentPage, emit, on, pixel } from "./state.ts";
import type { Cell } from "./types.ts";

export const paper = byId<HTMLCanvasElement>("pxPaper");
const ctx = context2d(paper);
const stage = byId("pxStage");
const frame = byId("pxFrame");
const zoomOutButton = byId<HTMLButtonElement>("pxZoomOut");
const zoomInButton = byId<HTMLButtonElement>("pxZoomIn");

/** What part of the page is on show. left and top are in squares. */
const view = { zoom: 1, left: 0, top: 0 };

/** The square under the mouse, where the brush outline is drawn. */
let pointer: Cell | null = null;

const gridSize = (): { width: number; height: number } => GRIDS[pixel.movie.grid];

export function setPointer(cell: Cell | null): void {
  if (cell?.x === pointer?.x && cell?.y === pointer?.y) return;
  pointer = cell;
  render();
}

/** Canvas pixels per square. */
const cellSize = (): number => (paper.width / gridSize().width) * view.zoom;

/** Screen pixels per square. */
export const screenCell = (): number => (paper.clientWidth / gridSize().width) * view.zoom;

function render(): void {
  if (!paper.width) return;
  const { grid, pages, current } = pixel.movie;
  const page = pixel.draft ?? currentPage();
  const cell = cellSize();
  const layer = (canvas: HTMLCanvasElement, alpha = 1): void => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(canvas, 0, 0);
    ctx.globalAlpha = 1;
  };

  ctx.setTransform(cell, 0, 0, cell, -view.left * cell, -view.top * cell);
  ctx.imageSmoothingEnabled = false;
  layer(toCanvas(flatten(makePage(page.scene), grid)));
  if (pixel.ghost && !pixel.playing) {
    for (let back = GHOST_ALPHAS.length; back > 0; back--) {
      const ghost = pages[current - back];
      if (ghost) layer(toCanvas(inkOf(ghost, grid)), GHOST_ALPHAS[back - 1]);
    }
  }
  layer(toCanvas(inkOf(page, grid)));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (pixel.playing) return;
  if (pixel.showGrid && cell / devicePixelRatio >= MIN_GRID_CELL) drawGrid(cell);
  if (pointer) drawBrushOutline(pointer, cell);
}

function drawGrid(cell: number): void {
  ctx.fillStyle = "rgb(120 130 160 / .32)";
  for (let x = Math.ceil(view.left); (x - view.left) * cell < paper.width; x++) {
    ctx.fillRect(Math.round((x - view.left) * cell), 0, 1, paper.height);
  }
  for (let y = Math.ceil(view.top); (y - view.top) * cell < paper.height; y++) {
    ctx.fillRect(0, Math.round((y - view.top) * cell), paper.width, 1);
  }
}

function drawBrushOutline(at: Cell, cell: number): void {
  const { tool, picking } = pixel;
  if (!picking && (tool === "move" || tool === "sticker" || tool === "scene")) return;
  const size = picking || tool === "fill" ? 1 : pixel.size + 1;
  const x = (brushStart(at.x, size) - view.left) * cell;
  const y = (brushStart(at.y, size) - view.top) * cell;
  // Dark on light, so it shows up on any color.
  for (const [width, color] of [[4, "#FFFFFF"], [2, "#1D2B5A"]] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.strokeRect(x, y, size * cell, size * cell);
  }
}

/** Where a screen position falls on the paper, from 0 to 1 each way. */
function fraction(clientX: number, clientY: number): { x: number; y: number } {
  const r = paper.getBoundingClientRect();
  return { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
}

/** The square at a screen position. May be off the page. */
export function cellAt({ clientX, clientY }: { clientX: number; clientY: number }): Cell {
  const { width, height } = gridSize();
  const f = fraction(clientX, clientY);
  return {
    x: Math.floor(view.left + (f.x * width) / view.zoom),
    y: Math.floor(view.top + (f.y * height) / view.zoom),
  };
}

export const isOnPage = ({ x, y }: Cell): boolean => x >= 0 && y >= 0 && x < gridSize().width && y < gridSize().height;

/** The part of a rectangle of squares that is on show, as fractions of the paper. Null if none is. */
export function onPaper({ x, y, w, h }: Rect): Rect | null {
  const { width, height } = gridSize();
  const across = (at: number): number => Math.max(0, Math.min(1, ((at - view.left) * view.zoom) / width));
  const down = (at: number): number => Math.max(0, Math.min(1, ((at - view.top) * view.zoom) / height));
  const [left, top] = [across(x), down(y)];
  const shown = { x: left, y: top, w: across(x + w) - left, h: down(y + h) - top };
  return shown.w > 0 && shown.h > 0 ? shown : null;
}

// ---------- Zooming ----------

function moved(): void {
  const { width, height } = gridSize();
  const limit = (value: number, size: number): number => Math.max(0, Math.min(size - size / view.zoom, value));
  view.left = limit(view.left, width);
  view.top = limit(view.top, height);
  zoomOutButton.disabled = view.zoom <= 1;
  zoomInButton.disabled = view.zoom >= MAX_ZOOM;
  emit("view");
}

/** Zoom while keeping the spot at a screen position still. */
export function zoomAt(factor: number, clientX: number, clientY: number): void {
  const { width, height } = gridSize();
  const f = fraction(clientX, clientY);
  const before = view.zoom;
  view.zoom = Math.max(1, Math.min(MAX_ZOOM, before * factor));
  view.left += f.x * width * (1 / before - 1 / view.zoom);
  view.top += f.y * height * (1 / before - 1 / view.zoom);
  moved();
}

export function zoomMiddle(factor: number): void {
  const r = paper.getBoundingClientRect();
  zoomAt(factor, r.left + r.width / 2, r.top + r.height / 2);
}

/** Slide the view by a distance in screen pixels. */
export function panBy(dx: number, dy: number): void {
  view.left += dx / screenCell();
  view.top += dy / screenCell();
  moved();
}

/** Make the paper as big as fits, with every square a whole number of screen pixels. */
function fitPaper(): void {
  const room = stage.getBoundingClientRect();
  if (!room.width || !room.height) return; // the other studio is on show
  const { width, height } = gridSize();
  const edges = frame.offsetWidth - frame.clientWidth;
  const space = Math.min((room.width - edges) / width, (room.height - edges - 6) / height);
  const cell = Math.max(1, Math.floor(space * devicePixelRatio));
  paper.width = cell * width;
  paper.height = cell * height;
  frame.style.width = `${paper.width / devicePixelRatio + edges}px`;
  frame.style.height = `${paper.height / devicePixelRatio + edges}px`;
  moved();
}

export function initView(): void {
  let { grid } = pixel.movie;
  on("movie", () => {
    if (grid !== pixel.movie.grid) {
      grid = pixel.movie.grid;
      view.zoom = 1;
      fitPaper();
    }
    render();
  });
  on("view", render);
  on("playing", render);
  on("tool", render);
  new ResizeObserver(fitPaper).observe(stage);
}
