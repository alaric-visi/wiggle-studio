import { makeCanvas } from "../dom.ts";
import { clip, union } from "../rect.ts";
import type { Rect } from "../types.ts";
import { type Texture, texture } from "./textures.ts";

/** How a finished mark goes onto the page. */
export interface Finish {
  opacity?: number;
  blend?: GlobalCompositeOperation;
  /** Holes to punch in the mark so the paper shows through. */
  holes?: Texture;
  /** Uneven colour within the mark. */
  tone?: Texture;
}

/**
 * Where a mark is drawn before it goes on the page. Keeping it apart means the
 * finish applies once to the whole mark, however much it crosses itself, and
 * that only the area it touched needs redrawing and remembering.
 */
export class Layer {
  readonly ctx: CanvasRenderingContext2D;
  finish: Finish = {};
  private readonly scratch: CanvasRenderingContext2D;
  private readonly width: number;
  private readonly height: number;
  private total: Rect | null = null;
  private fresh: Rect | null = null;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.ctx = makeCanvas(width, height);
    this.scratch = makeCanvas(width, height);
  }

  /** Note that an area has been drawn on. */
  touch(area: Rect): void {
    this.total = union(this.total, area);
    this.fresh = union(this.fresh, area);
  }

  /** Everything drawn on so far, in whole pixels. */
  get bounds(): Rect | null {
    return clip(this.total, this.width, this.height);
  }

  /** The area drawn on since last asked. */
  takeFresh(): Rect | null {
    const area = clip(this.fresh, this.width, this.height);
    this.fresh = null;
    return area;
  }

  /** Put part of the mark onto another canvas, with its finish. */
  paintOnto(target: CanvasRenderingContext2D, { x, y, w, h }: Rect): void {
    const { opacity = 1, blend = "source-over", holes, tone } = this.finish;
    let source = this.ctx;
    if (holes || tone) {
      source = this.scratch;
      source.clearRect(x, y, w, h);
      source.drawImage(this.ctx.canvas, x, y, w, h, x, y, w, h);
      if (tone) cover(source, "source-atop", tone);
      if (holes) cover(source, "destination-out", holes);
    }
    target.save();
    target.globalAlpha = opacity;
    target.globalCompositeOperation = blend;
    target.drawImage(source.canvas, x, y, w, h, x, y, w, h);
    target.restore();

    function cover(ctx: CanvasRenderingContext2D, operation: GlobalCompositeOperation, name: Texture): void {
      ctx.save();
      ctx.globalCompositeOperation = operation;
      ctx.fillStyle = texture(name);
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }
  }

  clear(): void {
    const area = this.bounds;
    if (area) this.ctx.clearRect(area.x, area.y, area.w, area.h);
    this.total = null;
    // What was there still needs wiping from the screen.
    if (area) this.fresh = union(this.fresh, area);
  }
}
