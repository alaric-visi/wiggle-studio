import { context2d } from "../dom.ts";
import type { Page, Point } from "../types.ts";
import { kindOf, onStroke } from "./kinds.ts";
import { type Mark, matrixOf } from "./mark.ts";
import { apply, invert } from "./placement.ts";

/** How near counts as touching, in paper pixels. Small fingers miss thin lines. */
const SLOP = 16;

/** The topmost mark at a place on the paper. */
export function pick(page: Page, p: Point, wanted: (mark: Mark) => boolean = () => true): Mark | null {
  const marks = page.marks.filter(wanted).reverse();
  const empty = !page.canvas || context2d(page.canvas).getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data[3] === 0;

  const isOn = (mark: Mark): boolean => {
    // Stickers and pictures have see-through corners, where a tap should miss.
    if (empty && (mark.look.kind === "sticker" || mark.look.kind === "picture")) return false;
    const toMark = invert(matrixOf(mark));
    const local = apply(toMark, p);
    const slop = SLOP * Math.hypot(toMark[0], toMark[1]);
    if (!kindOf(mark.look).hit(mark.look, local, slop)) return false;
    return !mark.cuts.some((cut) => onStroke(cut.stroke, apply(invert(cut.toMark), local), 0));
  };
  const isIn = (mark: Mark): boolean => kindOf(mark.look).surrounds?.(mark.look, apply(invert(matrixOf(mark)), p)) ?? false;

  return marks.find(isOn) ?? marks.find(isIn) ?? null;
}
