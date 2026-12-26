import { SIZES } from "../config";
import { state } from "../state";
import type { Point } from "../types";

let hue = 0;

/** One segment of a pencil, rainbow or eraser line. */
export function strokeSegment(ctx: CanvasRenderingContext2D, from: Point, to: Point): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (state.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = SIZES.eraser[state.size];
    ctx.strokeStyle = "#000";
  } else if (state.tool === "rainbow") {
    hue = (hue + 5) % 360;
    ctx.lineWidth = SIZES.line[state.size] * 1.6;
    ctx.strokeStyle = `hsl(${hue} 95% 55%)`;
  } else {
    ctx.lineWidth = SIZES.line[state.size];
    ctx.strokeStyle = state.color;
  }
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

/** One puff of dots, spread evenly over a circle. */
export function spray(ctx: CanvasRenderingContext2D, p: Point): void {
  const radius = SIZES.spray[state.size];
  ctx.fillStyle = state.color;
  for (let i = 0; i < radius * 1.2; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * radius;
    ctx.fillRect(p.x + Math.cos(angle) * distance, p.y + Math.sin(angle) * distance, 2, 2);
  }
}

export function stampSticker(ctx: CanvasRenderingContext2D, p: Point): void {
  ctx.save();
  ctx.font = `${SIZES.stamp[state.size]}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(state.stamp, p.x, p.y);
  ctx.restore();
}
