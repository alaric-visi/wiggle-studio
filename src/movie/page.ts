import { GIF_HEIGHT, GIF_WIDTH, HEIGHT, MAX_OPEN_PAGES, THUMB_HEIGHT, THUMB_WIDTH, WIDTH } from "../config.ts";
import { drawScene } from "../art/scenes.ts";
import { clearCanvas, context2d, makeCanvas, toPng } from "../dom.ts";
import { currentPage } from "../state.ts";
import type { Film } from "../export/film.ts";
import type { Mark } from "../marks/mark.ts";
import type { Page, SceneId } from "../types.ts";

// Pages are 6.4 MB each uncompressed, so only the most recently used stay open.
// The rest are kept as PNGs and opened again when needed.

/** Open pages, least recently used first. */
const openPages = new Set<Page>();
const opening = new Map<Page, Promise<CanvasRenderingContext2D>>();
/** A canvas ready for reuse, so playing a long movie doesn't keep allocating new ones. */
let spare: CanvasRenderingContext2D | null = null;

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** A page that is blank, or that opens from a PNG. */
export function makePage(scene: SceneId = "none", blob: Blob | null = null, marks: readonly Mark[] = [], id = newId()): Page {
  const thumb = document.createElement("canvas");
  thumb.width = THUMB_WIDTH;
  thumb.height = THUMB_HEIGHT;
  return { id, scene, marks, canvas: null, blob, version: 0, blobVersion: 0, blobMarks: marks, thumb };
}

function touch(page: Page): void {
  openPages.delete(page);
  openPages.add(page);
}

/** The page's drawing, uncompressing it first if need be. */
export function openPage(page: Page): Promise<CanvasRenderingContext2D> {
  if (page.canvas) {
    touch(page);
    return Promise.resolve(context2d(page.canvas));
  }
  let pending = opening.get(page);
  if (!pending) {
    pending = uncompress(page).finally(() => opening.delete(page));
    opening.set(page, pending);
  }
  return pending;
}

/** Give a page an empty canvas straight away. */
export function openBlank(page: Page): CanvasRenderingContext2D {
  const ctx = spare ?? makeCanvas(WIDTH, HEIGHT);
  spare = null;
  clearCanvas(ctx);
  page.canvas = ctx.canvas;
  touch(page);
  closeOldPages();
  // Only changed pages are left. Compress them now rather than wait for the next
  // save, which never comes while a child draws without a pause.
  if (openPages.size > MAX_OPEN_PAGES && !compressing) void compressPages().catch(() => {});
  return ctx;
}

async function uncompress(page: Page): Promise<CanvasRenderingContext2D> {
  const picture = page.blob && (await createImageBitmap(page.blob));
  const ctx = openBlank(page);
  if (picture) {
    ctx.drawImage(picture, 0, 0);
    picture.close();
  }
  return ctx;
}

/**
 * Free the least recently used pages beyond the limit, as long as nothing would be
 * lost. The two newest stay: they are in use right now, perhaps to copy one to the other.
 */
function closeOldPages(): void {
  for (const page of [...openPages].slice(0, -2)) {
    if (openPages.size <= MAX_OPEN_PAGES) return;
    if (page !== currentPage() && page.version === page.blobVersion) closePage(page);
  }
}

function closePage(page: Page): void {
  openPages.delete(page);
  if (!page.canvas) return;
  // Shrinking a canvas frees its memory at once, without waiting for the garbage collector.
  if (spare) page.canvas.width = 0;
  else spare = context2d(page.canvas);
  page.canvas = null;
}

/** Bring the page's PNG up to date with its drawing. */
async function compressPage(page: Page): Promise<void> {
  if (!page.canvas || page.version === page.blobVersion) return;
  const { canvas, version, marks } = page;
  const blob = await toPng(canvas);
  // A slower, older compression must not replace a newer one.
  if (version > page.blobVersion) {
    page.blob = blob;
    page.blobVersion = version;
    page.blobMarks = marks;
  }
}

let compressing: Promise<void> | null = null;

/** Compress every changed page, one at a time, then free what is over the limit. */
export async function compressPages(): Promise<void> {
  // If a round is under way, it may have passed a page that has changed since, so go again after it.
  while (compressing) await compressing.catch(() => {});
  compressing = (async () => {
    for (const page of [...openPages]) await compressPage(page);
  })();
  try {
    await compressing;
  } finally {
    compressing = null;
  }
  closeOldPages();
}

/** Close every page that isn't in the movie being opened. Its own may hold drawings not compressed yet. */
export function closeAllBut(movie: Page[]): void {
  staleThumbs.clear();
  for (const page of openPages) if (!movie.includes(page)) closePage(page);
}

export async function copyPage(page: Page): Promise<Page> {
  const { canvas } = await openPage(page);
  const copy = makePage(page.scene, null, page.marks);
  openBlank(copy).drawImage(canvas, 0, 0);
  // Share the compressed drawing if it is up to date. If not, the copy gets its own later.
  if (page.version === page.blobVersion) copy.blob = page.blob;
  else copy.version++;
  drawThumb(copy);
  return copy;
}

/** The scene with the drawing on top, at any size. */
function drawPage(
  ctx: CanvasRenderingContext2D,
  page: Page,
  drawing: CanvasImageSource | null,
  width: number,
  height: number,
): void {
  drawScene(ctx, page.scene, width, height);
  if (drawing) ctx.drawImage(drawing, 0, 0, width, height);
}

export function drawThumb(page: Page, drawing: CanvasImageSource | null = page.canvas): void {
  drawPage(context2d(page.thumb), page, drawing, THUMB_WIDTH, THUMB_HEIGHT);
}

const staleThumbs = new Set<Page>();
let refreshing = false;

/** Redraw thumbnails in the background, so nobody has to wait for a long movie's. */
export function refreshThumbs(pages: Page[]): void {
  for (const page of pages) staleThumbs.add(page);
  if (!refreshing) void refreshStale();
}

async function refreshStale(): Promise<void> {
  refreshing = true;
  // Pages added on the way are reached too.
  for (const page of staleThumbs) {
    staleThumbs.delete(page);
    await loadThumb(page).catch(() => {}); // a damaged page keeps a blank thumbnail
  }
  refreshing = false;
}

/** Draw a thumbnail for a page without opening the page. */
async function loadThumb(page: Page): Promise<void> {
  if (page.canvas || !page.blob) {
    drawThumb(page);
    return;
  }
  const { version } = page;
  const picture = await createImageBitmap(page.blob, {
    resizeWidth: THUMB_WIDTH,
    resizeHeight: THUMB_HEIGHT,
    resizeQuality: "high",
  });
  if (page.version === version) drawThumb(page, picture);
  picture.close();
}

/** The movie, ready to be saved. */
export function filmOf(pages: readonly Page[], fps: number): Film {
  return {
    pageCount: pages.length,
    fps,
    gifSize: { width: GIF_WIDTH, height: GIF_HEIGHT },
    fullSize: { width: WIDTH, height: HEIGHT },
    async paint(ctx, i) {
      const { canvas } = await openPage(pages[i]);
      ctx.imageSmoothingQuality = "high";
      drawPage(ctx, pages[i], canvas, ctx.canvas.width, ctx.canvas.height);
    },
  };
}
