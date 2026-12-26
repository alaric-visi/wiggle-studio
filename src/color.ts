import type { RGB } from "./types.ts";

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Lighter (amount above 0, up to 1 for white) or darker (below 0, down to -1 for black). */
export function shade(hex: string, amount: number, alpha = 1): string {
  const target = amount > 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  const [r, g, b] = hexToRgb(hex).map((c) => Math.round(c + (target - c) * t));
  return alpha === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`;
}
