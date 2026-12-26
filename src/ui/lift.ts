import { FULL_PAGE, HEIGHT, WIDTH } from "../config.ts";
import { makeCanvas } from "../dom.ts";
import { showPreview } from "../drawing/view.ts";
import { boundsOf, type Mark, matrixOf } from "../marks/mark.ts";
import { invert, type Placement } from "../marks/placement.ts";
import { paintMarks } from "../marks/render.ts";
import { clip } from "../rect.ts";
import type { Page, Rect } from "../types.ts";

// Lifting a mark off its page, so that it can be dragged smoothly however much is
// on the page. The page is drawn once in two layers, with the mark in between.

interface Lifted {
  /** Everything under the mark. */
  under: CanvasRenderingContext2D;
  /** Everything over it, if there is anything. */
  over: CanvasRenderingContext2D | null;
}

/** Kept until the mark is let go of, so only the first drag has to wait. */
let lifted: Lifted | null = null;
/** The mark by itself, while it is being dragged. */
let alone: CanvasRenderingContext2D | null = null;

export function isDragging(): boolean {
  return alone !== null;
}

function lift(page: Page, mark: Mark): Lifted {
  const place = page.marks.indexOf(mark);
  const [below, above] = [page.marks.slice(0, place), page.marks.slice(place + 1)];
  const under = makeCanvas(WIDTH, HEIGHT);
  if (above.length) {
    const over = makeCanvas(WIDTH, HEIGHT);
    paintMarks(under, below, FULL_PAGE);
    paintMarks(over, above, FULL_PAGE);
    return { under, over };
  }
  // The page already shows what's under it, apart from the part it covers.
  under.drawImage(page.canvas!, 0, 0);
  const hole = clip(boundsOf(mark), WIDTH, HEIGHT);
  if (hole) {
    under.clearRect(hole.x, hole.y, hole.w, hole.h);
    paintMarks(under, below, hole);
  }
  return { under, over: null };
}

/**
 * Show a mark being dragged. Its page must be open and its marks loaded.
 * @param where asked every time the paper is drawn
 */
export function showDragging(page: Page, mark: Mark, where: () => Placement): void {
  if (alone || !page.canvas) return;
  const { under, over } = (lifted ??= lift(page, mark));
  // Drawn in the middle of the paper, so that a mark half off the edge is all there.
  const centred = { ...mark, at: { ...mark.at, x: WIDTH / 2, y: HEIGHT / 2 } };
  const picture = (alone = makeCanvas(WIDTH, HEIGHT)).canvas;
  paintMarks(alone, [centred], FULL_PAGE);
  const back = invert(matrixOf(centred));
  showPreview((ctx) => {
    ctx.drawImage(under.canvas, 0, 0);
    ctx.save();
    ctx.transform(...matrixOf({ ...mark, at: where() }));
    ctx.transform(...back);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(picture, 0, 0);
    ctx.restore();
    if (over) ctx.drawImage(over.canvas, 0, 0);
  });
}

/** Go back to showing the page itself. */
export function stopDragging(): void {
  showPreview(null);
  free(alone);
  alone = null;
}

/** Forget the layers. They are out of date once anything but the lifted mark has changed. */
export function dropLayers(): void {
  free(lifted?.under);
  free(lifted?.over);
  lifted = null;
}

/** A quick way to draw the page again when only the lifted mark, and so nothing under it, has changed. */
export function paintFromLayers(marksFromHere: readonly Mark[]): ((ctx: CanvasRenderingContext2D, rect: Rect) => void) | undefined {
  const under = lifted?.under;
  return under && ((ctx, rect) => {
    const { x, y, w, h } = rect;
    ctx.drawImage(under.canvas, x, y, w, h, x, y, w, h);
    paintMarks(ctx, marksFromHere, rect);
  });
}

/** Free a canvas's memory at once, without waiting for the garbage collector. */
function free(ctx: CanvasRenderingContext2D | null | undefined): void {
  if (ctx) ctx.canvas.width = 0;
}
