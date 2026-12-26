import { HEIGHT, WIDTH } from "../config.ts";
import { context2d } from "../dom.ts";
import { drawShape, fillMark, shapeFinish, shapeMark, strokeMark } from "../marks/kinds.ts";
import { boundsOf, eraseFrom, type Mark, type ShapeLook } from "../marks/mark.ts";
import { paintMarks } from "../marks/render.ts";
import { editInk, record } from "../movie/edit.ts";
import { around, between, clip, grow } from "../rect.ts";
import { play } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import type { Page, Point, Rect, Tool } from "../types.ts";
import { type Brush, BRUSHES, type BrushId, type Dab, ERASER } from "./brushes.ts";
import { findRegion } from "./flood-fill.ts";
import { RecordedStroke, type StrokeRecord } from "./stroke.ts";
import { live, showLive } from "./view.ts";

/** What happens when a finger, pen or mouse touches the paper. */
export interface PaperTool {
  down(p: Dab, page: Page): void;
  move?(p: Dab): void;
  up?(p: Dab): void;
  /** Whether it needs every point along the way, not just the newest on each screen refresh. */
  traces?: boolean;
  /** The brush it paints with, if it paints. */
  brush?(): Brush;
  /** Whether mirror drawing works with it. */
  mirrors?: boolean;
}

const mirrorAt = (): number | null => (state.mirror ? WIDTH / 2 : null);

/** Make the live layer part of the page, as one undoable change that leaves the page with these marks. */
function commitLive(marks: readonly Mark[]): void {
  const bounds = live.bounds;
  if (!bounds) return;
  record(editInk(currentPage(), marks, bounds, (ctx) => {
    live.paintOnto(ctx, bounds);
    live.clear();
  }));
}

// ---------- Brushes and eraser ----------

const brushes: Record<BrushId | "eraser", Brush> = { ...BRUSHES, eraser: ERASER };

/** How often a brush that flows paints while held still, in milliseconds. */
const FLOW_INTERVAL = 40;

/** @param leave the page's marks once this stroke is part of it */
function brushTool(getBrush: () => BrushId | "eraser", leave: (marks: readonly Mark[], stroke: StrokeRecord) => readonly Mark[]): PaperTool {
  let stroke: RecordedStroke | null = null;
  let flow: number | undefined;
  return {
    brush: () => brushes[getBrush()],
    traces: true,
    mirrors: true,
    down(p) {
      const id = getBrush();
      const brush = brushes[id];
      const settings = {
        brush: id, color: state.color, size: brush.sizes[state.size], mirrorAt: mirrorAt(), seed: Math.floor(Math.random() * 2 ** 32),
      };
      stroke = new RecordedStroke(live, brush, settings, p);
      if (brush.flows) {
        flow = window.setInterval(() => {
          stroke?.hold();
          showLive();
        }, FLOW_INTERVAL);
      }
      showLive();
    },
    move(p) {
      stroke?.add(p);
      showLive();
    },
    up(p) {
      clearInterval(flow);
      if (!stroke) return;
      const done = stroke.end(p);
      stroke = null;
      commitLive(leave(currentPage().marks, done));
    },
  };
}

// ---------- Fill ----------

const fillTool: PaperTool = {
  down(p, page) {
    const image = context2d(page.canvas!).getImageData(0, 0, WIDTH, HEIGHT);
    const region = findRegion(image, p);
    if (!region) return;
    const mark = fillMark(region, state.fill, state.color);
    const area = clip(boundsOf(mark), WIDTH, HEIGHT)!;
    record(editInk(page, [...page.marks, mark], area, (ctx) => paintMarks(ctx, [mark], area)));
    play("fill");
  },
};

// ---------- Shapes ----------

const SHAPE_LINES = [9, 18, 34] as const;
/** A tap without a drag still gives a shape this big. */
const TAP_SHAPE = 260;

function boxBetween(a: Point, b: Point): Rect {
  const box = between(a, b);
  return Math.max(box.w, box.h) > 20 ? box : around(a.x, a.y, TAP_SHAPE / 2);
}

function shapeTool(): PaperTool {
  let start: Point = { x: 0, y: 0 };
  let marks: Mark[] = [];
  const stretchTo = (p: Point): void => {
    live.clear();
    live.finish = shapeFinish;
    const box = boxBetween(start, p);
    const middle = mirrorAt();
    const boxes = middle === null ? [box] : [box, { ...box, x: middle * 2 - box.x - box.w }];
    marks = boxes.map((box) => {
      const look: ShapeLook = {
        kind: "shape", shape: state.shape, color: state.color, filled: state.shapeFilled, line: SHAPE_LINES[state.size], box,
      };
      drawShape(live.ctx, look);
      live.touch(grow(box, look.line));
      return shapeMark(look);
    });
    showLive();
  };
  return {
    mirrors: true,
    down(p) {
      start = p;
      stretchTo(p);
    },
    move: stretchTo,
    up(p) {
      stretchTo(p);
      commitLive([...currentPage().marks, ...marks]);
      play("sticker");
    },
  };
}

/** What each tool does on the paper. Scenes only use the tray, and ui/selection.ts adds stickers and moving. */
export const paperTools: Partial<Record<Tool, PaperTool>> = {
  draw: brushTool(() => state.brush, (marks, stroke) => [...marks, strokeMark(stroke)]),
  eraser: brushTool(() => "eraser", (marks, stroke) => eraseFrom(marks, stroke, live.bounds!)),
  fill: fillTool,
  shape: shapeTool(),
};
