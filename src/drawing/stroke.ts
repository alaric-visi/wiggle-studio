import { type Random, seeded } from "../random.ts";
import { between, grow } from "../rect.ts";
import type { Point, Rect } from "../types.ts";
import type { Brush, BrushId, Dab, DrawStep, Pen } from "./brushes.ts";
import type { Finish } from "./layer.ts";

/** What a stroke draws on, usually a Layer. */
interface Surface {
  readonly ctx: CanvasRenderingContext2D;
  finish: Finish;
  touch(area: Rect): void;
}

interface StrokeOptions {
  brush: Brush;
  color: string;
  size: number;
  random?: Random;
  /** Reflect the stroke about a vertical line at this x. */
  mirrorAt?: number | null;
}

/** How far the line moves towards each new point. Lower is smoother but trails further behind. */
const FOLLOW = 0.62;
/** Pixels between the points worked out along each curve. */
const CURVE_STEP = 2;

const mix = (a: Dab, b: Dab, t: number): Dab => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  pressure: a.pressure + (b.pressure - a.pressure) * t,
});

/** One stroke of a brush, drawn on a layer as points arrive, with the shakes smoothed out. */
export class Stroke {
  private readonly layer: Surface;
  private readonly options: StrokeOptions;
  private readonly direction = { x: 1, y: 0 };
  /** Nothing is drawn until the pointer moves or lifts, so that strokes start out facing the right way. */
  private started = false;
  private readonly step: DrawStep;
  private readonly mirroredStep: DrawStep | null;
  private readonly spacing: number;
  /** The last point received, after smoothing. */
  private last: Dab;
  /** Where the curve has reached. */
  private curveEnd: Dab;
  /** Where the brush last drew. */
  private drawn: Dab;

  constructor(layer: Surface, options: StrokeOptions, start: Dab) {
    const { brush, color, size, random = Math.random, mirrorAt = null } = options;
    this.layer = layer;
    this.options = options;
    this.spacing = Math.max(CURVE_STEP, brush.spacing * size);
    this.last = this.curveEnd = this.drawn = start;
    layer.finish = brush;
    layer.ctx.lineCap = "round";
    layer.ctx.lineJoin = "round";
    const pen: Pen = { ctx: layer.ctx, color, size, random, direction: this.direction };
    this.step = brush.begin(pen);
    this.mirroredStep = mirrorAt === null ? null : brush.begin(pen);
  }

  add(point: Dab): void {
    const next = mix(this.last, point, FOLLOW);
    this.curveTo(this.last, mix(this.last, next, 0.5));
    this.last = next;
  }

  /** Paint again without moving, for brushes that flow. */
  hold(): void {
    // Browsers skip lines with no length, so make it a hair long.
    this.drawTo({ ...this.drawn, x: this.drawn.x + 0.1 });
  }

  /** Finish at the exact place the pointer was lifted. */
  end(point: Dab): void {
    this.curveTo(this.last, point);
    if (!this.started) this.hold();
    else if (Math.hypot(point.x - this.drawn.x, point.y - this.drawn.y) > 1) this.drawTo(point);
  }

  private curveTo(bend: Dab, end: Dab): void {
    const start = this.curveEnd;
    const length = Math.hypot(bend.x - start.x, bend.y - start.y) + Math.hypot(end.x - bend.x, end.y - bend.y);
    const steps = Math.ceil(length / CURVE_STEP);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const p = mix(mix(start, bend, t), mix(bend, end, t), t);
      if (Math.hypot(p.x - this.drawn.x, p.y - this.drawn.y) >= this.spacing) this.drawTo(p);
    }
    this.curveEnd = end;
  }

  private drawTo(to: Dab): void {
    const from = this.drawn;
    this.turnTowards(to.x - from.x, to.y - from.y);
    this.step(from, to);
    this.touchAround(from, to);
    if (this.mirroredStep) this.drawMirrored(this.mirroredStep, from, to, this.options.mirrorAt!);
    this.drawn = to;
  }

  private drawMirrored(step: DrawStep, from: Dab, to: Dab, about: number): void {
    const { ctx } = this.layer;
    ctx.save();
    ctx.transform(-1, 0, 0, 1, about * 2, 0);
    step(from, to);
    ctx.restore();
    this.touchAround({ x: about * 2 - from.x, y: from.y }, { x: about * 2 - to.x, y: to.y });
  }

  private touchAround(from: Point, to: Point): void {
    const reach = this.options.brush.reach * this.options.size + 3;
    this.layer.touch(grow(between(from, to), reach));
  }

  /** Swing the direction gradually, so ribbons and bristles turn corners smoothly. */
  private turnTowards(dx: number, dy: number): void {
    const length = Math.hypot(dx, dy);
    if (length < 0.5) return;
    const ease = this.started ? Math.min(1, (length / this.options.size) * 2.5) : 1;
    this.started = true;
    const x = this.direction.x + (dx / length - this.direction.x) * ease;
    const y = this.direction.y + (dy / length - this.direction.y) * ease;
    const size = Math.hypot(x, y);
    // Doubling straight back leaves no direction to speak of, so take the new one.
    this.direction.x = size > 0.1 ? x / size : dx / length;
    this.direction.y = size > 0.1 ? y / size : dy / length;
  }
}

/** All it takes to draw the same stroke again. */
export interface StrokeRecord {
  brush: BrushId | "eraser";
  color: string;
  size: number;
  seed: number;
  mirrorAt: number | null;
  /** x, y and pressure of every point, over and over. A pressure below 0 means it was held still. */
  points: Float32Array;
}

const HELD = -1;

/** Draws a stroke while noting everything down, so that it can be drawn again exactly. */
export class RecordedStroke {
  private readonly stroke: Stroke;
  private readonly settings: Omit<StrokeRecord, "points">;
  private readonly points: number[] = [];

  constructor(layer: Surface, brush: Brush, settings: Omit<StrokeRecord, "points">, start: Dab) {
    this.settings = settings;
    this.stroke = new Stroke(layer, { ...settings, brush, random: seeded(settings.seed) }, this.note(start));
  }

  add(point: Dab): void {
    this.stroke.add(this.note(point));
  }

  hold(): void {
    this.points.push(0, 0, HELD);
    this.stroke.hold();
  }

  end(point: Dab): StrokeRecord {
    this.stroke.end(this.note(point));
    return { ...this.settings, points: Float32Array.from(this.points) };
  }

  /** Use the numbers exactly as they will be stored, or the copy would come out slightly different. */
  private note({ x, y, pressure }: Dab): Dab {
    const point = { x: Math.fround(x), y: Math.fround(y), pressure: Math.fround(pressure) };
    this.points.push(point.x, point.y, point.pressure);
    return point;
  }
}

export function redrawStroke(ctx: CanvasRenderingContext2D, brush: Brush, { points, seed, ...settings }: StrokeRecord): void {
  const dab = (i: number): Dab => ({ x: points[i], y: points[i + 1], pressure: points[i + 2] });
  const surface: Surface = { ctx, finish: {}, touch() {} };
  const stroke = new Stroke(surface, { ...settings, brush, random: seeded(seed) }, dab(0));
  const last = points.length - 3;
  for (let i = 3; i < last; i += 3) {
    if (points[i + 2] === HELD) stroke.hold();
    else stroke.add(dab(i));
  }
  stroke.end(dab(last));
}

/** The places a recorded stroke went through. */
export function pathOf({ points }: StrokeRecord): Point[] {
  const path: Point[] = [];
  for (let i = 0; i < points.length; i += 3) if (points[i + 2] !== HELD) path.push({ x: points[i], y: points[i + 1] });
  return path;
}
