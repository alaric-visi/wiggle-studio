import type { Brush } from "../drawing/brushes.ts";
import { Layer } from "../drawing/layer.ts";
import { Stroke } from "../drawing/stroke.ts";
import { seeded } from "../random.ts";

const WIDTH = 288;
const HEIGHT = 184;
const layer = new Layer(WIDTH, HEIGHT);

/** Draw a sample squiggle with the real brush, so its button shows exactly what it does. */
export function drawBrushPreview(ctx: CanvasRenderingContext2D, brush: Brush, color: string): void {
  const size = Math.max(26, Math.min(66, brush.sizes[1] * 0.85));
  const at = (t: number) => ({ x: 48 + t * 192, y: 96 - Math.sin(t * Math.PI * 2) * 38, pressure: 0.75 });
  layer.clear();
  const stroke = new Stroke(layer, { brush, color, size, random: seeded(3) }, at(0));
  for (let i = 1; i < 24; i++) stroke.add(at(i / 24));
  stroke.end(at(1));

  ctx.save();
  ctx.scale(ctx.canvas.width / WIDTH, ctx.canvas.height / HEIGHT);
  ctx.imageSmoothingQuality = "high";
  const { bounds } = layer;
  if (bounds) layer.paintOnto(ctx, bounds);
  ctx.restore();
}
