import { shade } from "../color.ts";
import { clearCanvas, loadImage } from "../dom.ts";
import { INK, svg } from "./sticker-kit.ts";
import { SHEETS } from "./sticker-pictures.ts";

/** Draws a sticker centred on 0,0 at the given size. */
export type StickerArt = (ctx: CanvasRenderingContext2D, size: number) => void;

export const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?"];

const pictures: Record<string, string> = Object.assign({}, ...Object.values(SHEETS).map((sheet) => sheet.stickers));

/** Stickers without a picture are letters. */
export function isLetter(id: string): boolean {
  return !(id in pictures);
}

const images = new Map<string, HTMLImageElement>();
const LETTER_FONT = '800 100px "Baloo 2"';

/** Get a sticker ready, so that stickerArt can draw it at once. */
export async function loadSticker(id: string): Promise<void> {
  if (isLetter(id)) await document.fonts.load(LETTER_FONT).catch(() => []);
  else if (!images.has(id)) images.set(id, await loadImage(`data:image/svg+xml,${encodeURIComponent(svg(pictures[id]))}`));
}

/** How to draw a sticker that has been loaded. Letters take the chosen color. */
export function stickerArt(id: string, color: string): StickerArt {
  if (isLetter(id)) return letterArt(id, color);
  const image = images.get(id);
  if (!image) throw new Error(`Sticker ${id} isn't loaded`);
  return (ctx, size) => ctx.drawImage(image, -size / 2, -size / 2, size, size);
}

/** A chunky, shiny letter. */
function letterArt(letter: string, color: string): StickerArt {
  return (ctx, size) => {
    ctx.save();
    ctx.scale(size / 100, size / 100);
    ctx.font = LETTER_FONT;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText(letter);
    const y = (up - down) / 2;
    ctx.lineWidth = 16;
    ctx.strokeStyle = INK;
    ctx.strokeText(letter, 0, y + 3);
    ctx.strokeText(letter, 0, y);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#FFFFFF";
    ctx.strokeText(letter, 0, y);
    const fade = ctx.createLinearGradient(0, y - up, 0, y);
    fade.addColorStop(0, shade(color, 0.35));
    fade.addColorStop(0.5, color);
    fade.addColorStop(1, shade(color, -0.25));
    ctx.fillStyle = fade;
    ctx.fillText(letter, 0, y);
    ctx.restore();
  };
}

/** Fill a canvas with a sticker. */
export async function showSticker(ctx: CanvasRenderingContext2D, id: string, color: string): Promise<void> {
  await loadSticker(id);
  const { width, height } = ctx.canvas;
  clearCanvas(ctx);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  stickerArt(id, color)(ctx, Math.min(width, height));
  ctx.restore();
}
