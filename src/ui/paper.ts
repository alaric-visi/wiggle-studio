import { HEIGHT, WIDTH } from "../config.ts";
import { byId } from "../dom.ts";
import { on } from "../events.ts";
import { paperTools } from "../drawing/paper-tools.ts";
import { state } from "../state.ts";

const stage = byId("stage");
const frame = byId("frame");
const paper = byId("paper");
const ring = byId("ring");

/** Make the paper as big as its space allows, keeping its shape. */
function fitPaper(): void {
  const room = stage.getBoundingClientRect();
  const edges = frame.offsetWidth - frame.clientWidth;
  const scale = Math.max(0.08, Math.min((room.width - edges) / WIDTH, (room.height - edges - 6) / HEIGHT));
  frame.style.width = `${WIDTH * scale + edges}px`;
  frame.style.height = `${HEIGHT * scale + edges}px`;
}

/** A ring that shows how big the brush is. Fingers don't need one. */
function moveRing(e: PointerEvent): void {
  const brush = paperTools[state.tool]?.brush?.();
  ring.hidden = !brush || e.pointerType === "touch";
  if (!brush || ring.hidden) return;
  const r = paper.getBoundingClientRect();
  ring.style.width = ring.style.height = `${(brush.sizes[state.size] * r.width) / WIDTH}px`;
  ring.style.left = `${e.clientX - r.left}px`;
  ring.style.top = `${e.clientY - r.top}px`;
}

export function initPaper(): void {
  new ResizeObserver(fitPaper).observe(stage);
  fitPaper();
  paper.addEventListener("pointermove", moveRing);
  paper.addEventListener("pointerleave", () => { ring.hidden = true; });
  on("tool", () => {
    paper.dataset.tool = state.tool;
    byId("mirrorLine").hidden = !state.mirror || !paperTools[state.tool]?.mirrors;
  });
}
