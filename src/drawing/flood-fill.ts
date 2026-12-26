import type { RGB } from "../types";

/** How different (summed over r, g and b) a pixel can be and still get filled. */
const TOLERANCE = 90;

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function difference(a: RGB, b: RGB): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

/** Scanline flood fill, changing the image in place. */
export function floodFill(image: ImageData, startX: number, startY: number, fill: RGB): void {
  const { width, height, data } = image;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;

  // Treat transparent pixels as white paper so fills match what the child sees.
  const colorAt = (pixel: number): RGB => {
    const i = pixel * 4;
    const alpha = data[i + 3] / 255;
    const white = 255 * (1 - alpha);
    return [data[i] * alpha + white, data[i + 1] * alpha + white, data[i + 2] * alpha + white];
  };

  const target = colorAt(sy * width + sx);
  if (difference(target, fill) < 10) return;

  const seen = new Uint8Array(width * height);
  const fillable = (pixel: number): boolean =>
    !seen[pixel] && difference(colorAt(pixel), target) <= TOLERANCE;

  const stack: Array<[x: number, y: number]> = [[sx, sy]];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const [x, y] = next;
    let left = x;
    while (left >= 0 && fillable(y * width + left)) left--;
    left++;

    // Fill rightwards, queueing the start of each fillable run above and below.
    let runAbove = false;
    let runBelow = false;
    for (let cx = left; cx < width; cx++) {
      const pixel = y * width + cx;
      if (!fillable(pixel)) break;
      seen[pixel] = 1;
      const i = pixel * 4;
      data[i] = fill[0];
      data[i + 1] = fill[1];
      data[i + 2] = fill[2];
      data[i + 3] = 255;

      if (y > 0) {
        const open = fillable(pixel - width);
        if (open && !runAbove) stack.push([cx, y - 1]);
        runAbove = open;
      }
      if (y < height - 1) {
        const open = fillable(pixel + width);
        if (open && !runBelow) stack.push([cx, y + 1]);
        runBelow = open;
      }
    }
  }
}
