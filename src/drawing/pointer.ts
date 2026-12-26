import { HEIGHT, WIDTH } from "../config";
import { commitPage, pushUndo } from "../pages";
import { stop } from "../playback";
import { blip } from "../sound";
import { currentFrame, state } from "../state";
import type { Point } from "../types";
import { paper, pointerPosition, render } from "../ui/paper";
import { spray, stampSticker, strokeSegment } from "./brushes";
import { floodFill, hexToRgb } from "./flood-fill";

/** Where the line has got to, or null when nothing is being drawn. */
let last: Point | null = null;

function onDown(e: PointerEvent): void {
  stop();
  if (e.pointerType === "mouse" && e.button !== 0) return;
  try {
    paper.setPointerCapture(e.pointerId);
  } catch {
    // The pointer has already gone; the line still draws while it's over the paper.
  }
  const p = pointerPosition(e);
  const { ctx } = currentFrame();
  pushUndo();

  if (state.tool === "fill") {
    const image = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    floodFill(image, p.x, p.y, hexToRgb(state.color));
    ctx.putImageData(image, 0, 0);
    blip(380, 0.15, "sine", 0.15);
    commitPage();
    return;
  }
  if (state.tool === "stamp") {
    stampSticker(ctx, p);
    blip(720, 0.09, "square", 0.06);
    commitPage();
    return;
  }

  last = p;
  if (state.tool === "spray") spray(ctx, p);
  else strokeSegment(ctx, p, { x: p.x + 0.01, y: p.y }); // a dot
  render();
}

function onMove(e: PointerEvent): void {
  if (!last) return;
  // If the button was let go somewhere we didn't hear about (outside the window), stop the line.
  if (e.buttons === 0) {
    endLine();
    return;
  }
  // Some browsers lack getCoalescedEvents, and it can come back empty.
  const coalesced = e.getCoalescedEvents?.() ?? [];
  const { ctx } = currentFrame();
  for (const event of coalesced.length ? coalesced : [e]) {
    const p = pointerPosition(event);
    if (state.tool === "spray") spray(ctx, p);
    else strokeSegment(ctx, last, p);
    last = p;
  }
  render();
}

function endLine(): void {
  if (!last) return;
  last = null;
  commitPage();
}

export function initPointer(): void {
  paper.addEventListener("pointerdown", onDown);
  paper.addEventListener("pointermove", onMove);
  paper.addEventListener("pointerup", endLine);
  paper.addEventListener("pointercancel", endLine);
  paper.addEventListener("lostpointercapture", endLine);
  window.addEventListener("pointerup", endLine);
  window.addEventListener("blur", endLine);
}
