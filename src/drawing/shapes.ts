import type { Rect } from "../types.ts";

type Path = (ctx: CanvasRenderingContext2D, box: Rect) => void;

export const starPath: Path = (ctx, { x, y, w, h }) => {
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.46 : 1;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + (w / 2) * (1 + Math.cos(angle) * r * 1.05);
    const py = y + (h / 2) * (1.05 + Math.sin(angle) * r * 1.05);
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
};

export const heartPath: Path = (ctx, { x, y, w, h }) => {
  const at = (px: number, py: number): [number, number] => [x + w * px, y + h * py];
  ctx.moveTo(...at(0.5, 0.98));
  ctx.bezierCurveTo(...at(0.2, 0.74), ...at(-0.02, 0.56), ...at(0, 0.3));
  ctx.bezierCurveTo(...at(0.02, 0.02), ...at(0.38, -0.06), ...at(0.5, 0.22));
  ctx.bezierCurveTo(...at(0.62, -0.06), ...at(0.98, 0.02), ...at(1, 0.3));
  ctx.bezierCurveTo(...at(1.02, 0.56), ...at(0.8, 0.74), ...at(0.5, 0.98));
  ctx.closePath();
};

const polygon = (points: readonly (readonly [number, number])[]): Path => (ctx, { x, y, w, h }) => {
  points.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * w, y + py * h) : ctx.moveTo(x + px * w, y + py * h)));
  ctx.closePath();
};

export const SHAPES = {
  circle: { label: "Circle", path: (ctx, { x, y, w, h }) => ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2) },
  square: { label: "Square", path: (ctx, { x, y, w, h }) => ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.06) },
  triangle: { label: "Triangle", path: polygon([[0.5, 0], [1, 1], [0, 1]]) },
  star: { label: "Star", path: starPath },
  heart: { label: "Heart", path: heartPath },
  bolt: { label: "Lightning", path: polygon([[0.6, 0], [0.12, 0.56], [0.46, 0.56], [0.32, 1], [0.9, 0.38], [0.54, 0.38], [0.78, 0]]) },
  cloud: {
    label: "Cloud",
    path(ctx, { x, y, w, h }) {
      ctx.moveTo(x + w * 0.2, y + h * 0.95);
      ctx.bezierCurveTo(x - w * 0.06, y + h * 0.95, x - w * 0.06, y + h * 0.45, x + w * 0.18, y + h * 0.48);
      ctx.bezierCurveTo(x + w * 0.16, y - h * 0.02, x + w * 0.56, y - h * 0.12, x + w * 0.63, y + h * 0.27);
      ctx.bezierCurveTo(x + w * 0.84, y + h * 0.12, x + w * 0.97, y + h * 0.36, x + w * 0.88, y + h * 0.52);
      ctx.bezierCurveTo(x + w * 1.07, y + h * 0.6, x + w * 1.02, y + h * 0.95, x + w * 0.82, y + h * 0.95);
      ctx.closePath();
    },
  },
  bubble: {
    label: "Speech",
    path(ctx, { x, y, w, h }) {
      const bottom = y + h * 0.78;
      const r = Math.min(w, h) * 0.22;
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, bottom, r);
      ctx.arcTo(x + w, bottom, x, bottom, r);
      ctx.lineTo(x + w * 0.45, bottom);
      ctx.lineTo(x + w * 0.2, y + h);
      ctx.lineTo(x + w * 0.25, bottom);
      ctx.arcTo(x, bottom, x, y, Math.min(r, w * 0.24));
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },
  },
} as const satisfies Record<string, { label: string; path: Path }>;

export type ShapeId = keyof typeof SHAPES;
