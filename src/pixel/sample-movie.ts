import { makePage } from "./page.ts";
import { type PaintedCell, pieceFrom, stickerPiece } from "./piece.ts";
import { STICKERS } from "./stickers.ts";
import type { PixelPage } from "./types.ts";

const PAGES = 12;

/** A rocket blasting off through space, shown on a first visit. Made for the medium grid. */
export function sampleMovie(): PixelPage[] {
  const rocket = STICKERS.find((s) => s.name === "Rocket")!;
  return Array.from({ length: PAGES }, (_, i) => {
    const at = { x: 26 + Math.round(Math.sin(i) * 1.4), y: 30 - i * 4 + Math.max(0, 3 - i) };
    const top = at.y + Math.ceil(rocket.height / 2);
    const length = i === 0 ? 2 : 4 + (i % 2) * 2;
    const flame: PaintedCell[] = [];
    for (let y = 0; y < length; y++) {
      const half = y < length / 2 ? 1 : 0;
      for (let x = -half; x <= half; x++) {
        flame.push({ x: at.x + x, y: top + y, color: x === 0 && y < length - 1 ? 0xffc93c : 0xff5b4a });
      }
    }
    return makePage("space", [pieceFrom("picture", flame)!, stickerPiece(rocket, at, 1)]);
  });
}
