import { HEIGHT, LEGACY_STORAGE_KEY, WIDTH } from "../config.ts";
import { clearCanvas, loadImage, makeCanvas, toPng } from "../dom.ts";
import { pictureMark } from "../marks/kinds.ts";
import { makePage } from "../movie/page.ts";
import type { Page } from "../types.ts";

interface LegacyMovie {
  fps?: number;
  /** One PNG data URL per page. */
  frames: string[];
}

function readLegacy(): LegacyMovie | null {
  try {
    const data = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) ?? "null") as Partial<LegacyMovie> | null;
    return data && Array.isArray(data.frames) && data.frames.length ? { fps: data.fps, frames: data.frames } : null;
  } catch {
    return null;
  }
}

async function enlarge(source: string, ctx: CanvasRenderingContext2D): Promise<Page> {
  try {
    const picture = await loadImage(source);
    clearCanvas(ctx);
    ctx.drawImage(picture, 0, 0, WIDTH, HEIGHT);
    const blob = await toPng(ctx.canvas);
    return makePage("none", blob, [pictureMark(blob)]);
  } catch {
    // One damaged page comes back blank rather than losing the whole movie.
    return makePage();
  }
}

/** The movie version 1 left behind, enlarged to today's paper. The original is left in place. */
export async function loadLegacyMovie(): Promise<{ pages: Page[]; fps?: number } | null> {
  const saved = readLegacy();
  if (!saved) return null;
  const ctx = makeCanvas(WIDTH, HEIGHT);
  ctx.imageSmoothingQuality = "high";
  const pages: Page[] = [];
  for (const frame of saved.frames) pages.push(await enlarge(frame, ctx));
  return { pages, fps: saved.fps };
}
