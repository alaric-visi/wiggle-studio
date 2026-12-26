import { HEIGHT, WIDTH } from "../config.ts";
import { ERASER } from "../drawing/brushes.ts";
import { Layer } from "../drawing/layer.ts";
import { redrawStroke } from "../drawing/stroke.ts";
import { clip, grow, intersect } from "../rect.ts";
import type { Rect } from "../types.ts";
import { kindOf } from "./kinds.ts";
import { boundsOf, type Mark, matrixOf } from "./mark.ts";
import { closeOldPictures } from "./pictures.ts";
import { wobble, WOBBLE_REACH } from "./wobble.ts";

/** Where marks are drawn again, apart from the layer the child draws on. Made when first needed. */
let workshop: Layer | null = null;

/** Get everything these marks need, so that paintMarks can draw them at once. */
export async function loadMarks(marks: readonly Mark[]): Promise<void> {
  await Promise.all(marks.map(({ look }) => kindOf(look).load?.(look)));
  closeOldPictures(new Set(marks.flatMap(({ look }) => (look.kind === "picture" ? [look.blob] : []))));
}

/** Draw marks in order onto part of a page. They must have been loaded. */
export function paintMarks(target: CanvasRenderingContext2D, marks: readonly Mark[], area: Rect): void {
  for (const mark of marks) {
    const part = clip(intersect(boundsOf(mark), area), WIDTH, HEIGHT);
    if (part) paintMark(target, mark, part);
  }
}

function paintMark(target: CanvasRenderingContext2D, mark: Mark, part: Rect): void {
  workshop ??= new Layer(WIDTH, HEIGHT);
  const { ctx } = workshop;
  for (const { finish, whole, draw } of kindOf(mark.look).coats(mark.look)) {
    // A wobble brings in pixels from just outside.
    const drawn = clip(whole ? boundsOf(mark) : grow(part, mark.wobbles.length * WOBBLE_REACH), WIDTH, HEIGHT)!;
    ctx.save();
    ctx.beginPath();
    ctx.rect(drawn.x, drawn.y, drawn.w, drawn.h);
    ctx.clip();
    ctx.transform(...matrixOf(mark));
    ctx.save();
    draw(ctx);
    ctx.restore();
    ctx.globalCompositeOperation = "destination-out";
    for (const { stroke, toMark } of mark.cuts) {
      ctx.save();
      ctx.transform(...toMark);
      redrawStroke(ctx, ERASER, stroke);
      ctx.restore();
    }
    ctx.restore();
    for (const seed of mark.wobbles) {
      ctx.putImageData(wobble(ctx.getImageData(drawn.x, drawn.y, drawn.w, drawn.h), drawn, seed), drawn.x, drawn.y);
    }
    workshop.touch(drawn);
    workshop.finish = finish;
    workshop.paintOnto(target, part);
    workshop.clear();
  }
}
