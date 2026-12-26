import { HEIGHT, WIDTH } from "../config.ts";
import { byId } from "../dom.ts";
import { emit, on } from "../events.ts";
import { stop } from "../movie/playback.ts";
import { currentPage, state } from "../state.ts";
import type { Point } from "../types.ts";
import type { Dab } from "./brushes.ts";
import { type PaperTool, paperTools } from "./paper-tools.ts";

const paper = byId<HTMLCanvasElement>("paper");

/** What is touching the paper: which pointer, using which tool, and where it was last. */
let active: { id: number; tool: PaperTool; last: Dab; time: number } | null = null;

/** Convert a place on screen to paper pixels. */
export function toPaper(e: { clientX: number; clientY: number }): Point {
  const r = paper.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * WIDTH) / r.width, y: ((e.clientY - r.top) * HEIGHT) / r.height };
}

/** Pens report how hard they press. For fingers and mice, going slower counts as pressing harder. */
function pressureAt(e: PointerEvent, p: Point, last: Dab, elapsed: number): number {
  if (e.pointerType === "pen") return e.pressure;
  const speed = Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1, elapsed);
  const target = Math.max(0.35, 1 - speed * 0.12);
  return last.pressure + (target - last.pressure) * 0.25;
}

function onDown(e: PointerEvent): void {
  // One finger draws; a resting palm or second finger is ignored.
  if (active || (e.pointerType === "mouse" && e.button !== 0)) return;
  stop();
  const tool = paperTools[state.tool];
  const page = currentPage();
  if (!tool || state.locked || !page.canvas) return;
  try {
    paper.setPointerCapture(e.pointerId);
  } catch {
    // The pointer has already gone; the line still draws while it's over the paper.
  }
  const start: Dab = { ...toPaper(e), pressure: e.pointerType === "pen" ? e.pressure : 0.8 };
  active = { id: e.pointerId, tool, last: start, time: e.timeStamp };
  tool.down(start, page);
}

function onMove(e: PointerEvent): void {
  if (!active || e.pointerId !== active.id) return;
  // If the button was let go somewhere we didn't hear about (outside the window), stop the line.
  if (e.buttons === 0) {
    finish();
    return;
  }
  // Some browsers lack getCoalescedEvents, and it can come back empty.
  const events = (active.tool.traces && e.getCoalescedEvents?.()) || [];
  for (const event of events.length ? events : [e]) {
    const p = toPaper(event);
    active.last = { ...p, pressure: pressureAt(event, p, active.last, event.timeStamp - active.time) };
    active.time = event.timeStamp;
    active.tool.move?.(active.last);
  }
}

function onUp(e: PointerEvent): void {
  if (e.pointerId === active?.id) finish();
}

function finish(): void {
  if (!active) return;
  const { tool, last } = active;
  active = null;
  tool.up?.(last);
}

export function initPointer(): void {
  paper.addEventListener("pointerdown", onDown);
  paper.addEventListener("pointermove", onMove);
  paper.addEventListener("lostpointercapture", onUp);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("blur", finish);
  on("settle", finish);
  window.addEventListener("pagehide", () => emit("settle"));
}
