import { shade } from "../color.ts";
import { makeCanvas } from "../dom.ts";
import { around } from "../rect.ts";
import type { Rect } from "../types.ts";
import { starPath, heartPath } from "./shapes.ts";

/** A way to color an area in. */
export interface Fill {
  label: string;
  style(ctx: CanvasRenderingContext2D, color: string, area: Rect): string | CanvasGradient | CanvasPattern;
}

/** A repeating pattern: a pale background with something drawn on it. */
function pattern(label: string, size: number, draw: (ctx: CanvasRenderingContext2D, color: string, size: number) => void): Fill {
  return {
    label,
    style(ctx, color) {
      const t = makeCanvas(size, size);
      t.fillStyle = shade(color, 0.55);
      t.fillRect(0, 0, size, size);
      t.fillStyle = t.strokeStyle = color;
      draw(t, color, size);
      return ctx.createPattern(t.canvas, "repeat")!;
    },
  };
}

/** Draw a small shape in the middle and at the corners, for an even all-over pattern. */
function staggered(ctx: CanvasRenderingContext2D, size: number, draw: (x: number, y: number) => void): void {
  for (const [x, y] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]]) {
    ctx.beginPath();
    draw(x * size, y * size);
    ctx.fill();
  }
}

export const FILLS = {
  plain: { label: "Plain", style: (_ctx, color) => color },
  fade: {
    label: "Fade",
    style(ctx, color, { x, y, h }) {
      const fade = ctx.createLinearGradient(x, y, x, y + h);
      fade.addColorStop(0, shade(color, 0.45));
      fade.addColorStop(0.55, color);
      fade.addColorStop(1, shade(color, -0.22));
      return fade;
    },
  },
  dots: pattern("Dots", 72, (ctx, _c, size) => staggered(ctx, size, (x, y) => ctx.arc(x, y, 14, 0, Math.PI * 2))),
  stripes: pattern("Stripes", 64, (ctx, _c, size) => {
    ctx.lineWidth = 23;
    for (const shift of [-size, 0, size]) {
      ctx.beginPath();
      ctx.moveTo(shift - 16, size + 16);
      ctx.lineTo(shift + size + 16, -16);
      ctx.stroke();
    }
  }),
  stars: pattern("Stars", 96, (ctx, _c, size) => staggered(ctx, size, (x, y) => starPath(ctx, around(x, y, 21)))),
  hearts: pattern("Hearts", 92, (ctx, _c, size) => staggered(ctx, size, (x, y) => heartPath(ctx, around(x, y, 19)))),
  scales: pattern("Scales", 64, (ctx, color, size) => {
    ctx.lineWidth = 5;
    for (const [row, shift] of [[2, 0], [1, 0.5], [0, 0], [-1, 0.5]]) {
      for (let i = -1; i <= 1; i++) {
        const x = (i + 0.5 + shift) * size;
        const y = (row * size) / 2;
        const shine = ctx.createRadialGradient(x, y, 4, x, y, size / 2);
        shine.addColorStop(0, shade(color, 0.5));
        shine.addColorStop(1, color);
        ctx.fillStyle = shine;
        ctx.strokeStyle = shade(color, -0.22);
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
  }),
  bricks: pattern("Bricks", 96, (ctx, color, size) => {
    const brick = (x: number, y: number, tone: number): void => {
      ctx.fillStyle = shade(color, tone);
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, size - 6, size / 2 - 6, 6);
      ctx.fill();
    };
    brick(0, 0, 0);
    brick(-size / 2, size / 2, -0.1);
    brick(size / 2, size / 2, -0.1);
  }),
} as const satisfies Record<string, Fill>;

export type FillId = keyof typeof FILLS;

/** Color in a cut-out picture, keeping its outline. */
export function colorIn(cutout: ImageData, style: (ctx: CanvasRenderingContext2D) => ReturnType<Fill["style"]>, at: Rect): HTMLCanvasElement {
  const ctx = makeCanvas(cutout.width, cutout.height);
  ctx.putImageData(cutout, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  // Line patterns up with the paper so that neighbouring fills match.
  ctx.translate(-at.x, -at.y);
  ctx.fillStyle = style(ctx);
  ctx.fillRect(at.x, at.y, cutout.width, cutout.height);
  return ctx.canvas;
}
