import { isLetter, loadSticker, stickerArt } from "../art/stickers.ts";
import { shade } from "../color.ts";
import { FULL_PAGE, HEIGHT, WIDTH } from "../config.ts";
import { makeCanvas } from "../dom.ts";
import { type Brush, BRUSHES, ERASER } from "../drawing/brushes.ts";
import { colorIn, FILLS } from "../drawing/fills.ts";
import { fromRuns, type Region, regionPicture, toRuns } from "../drawing/flood-fill.ts";
import type { Finish } from "../drawing/layer.ts";
import { SHAPES } from "../drawing/shapes.ts";
import { pathOf, redrawStroke, type StrokeRecord } from "../drawing/stroke.ts";
import { around, grow } from "../rect.ts";
import type { Point, Rect } from "../types.ts";
import { distanceToSegment, type FillLook, type Look, type Mark, type PictureLook, type ShapeLook, type StickerLook, type StrokeLook } from "./mark.ts";
import { loadPicture, pictureFor } from "./pictures.ts";
import { whereDrawn } from "./placement.ts";

/** One go at painting a mark. Most take one; a fill also goes underneath the lines around it. */
export interface Coat {
  finish: Finish;
  /** Always draw all of it. A path's edges come out slightly differently when it is clipped. */
  whole?: boolean;
  draw(ctx: CanvasRenderingContext2D): void;
}

/** What each kind of mark knows about itself. Points and drawing use the coordinates it was made in. */
interface Kind<L extends Look> {
  load?(look: L): Promise<void>;
  coats(look: L): Coat[];
  /** Whether a point is on it, or within `slop` of it. */
  hit(look: L, p: Point, slop: number): boolean;
  /** Whether a point is in its empty middle, which counts if nothing else is there. */
  surrounds?(look: L, p: Point): boolean;
  /** Whether it can be given another color. */
  takesColor(look: L): boolean;
}

/** How far a fill creeps under the lines around it, so that no pale gap is left. */
const CREEP = 3;
/** Stickers are all drawn this big, then placed at the size they need. */
const STICKER = around(0, 0, 50);

const inside = ({ x, y, w, h }: Rect, p: Point): boolean => p.x >= x && p.y >= y && p.x <= x + w && p.y <= y + h;

/** A tiny canvas for asking whether a point is in a path. */
let probe: CanvasRenderingContext2D | null = null;

function shapeProbe({ shape, box, line }: ShapeLook, slop: number): CanvasRenderingContext2D {
  probe ??= makeCanvas(1, 1);
  probe.lineWidth = line + slop * 2;
  probe.beginPath();
  SHAPES[shape].path(probe, box);
  return probe;
}

export function brushFor({ brush }: StrokeRecord): Brush {
  return brush === "eraser" ? ERASER : BRUSHES[brush];
}

/** Whether a point is on a recorded stroke, or its reflection. */
export function onStroke(stroke: StrokeRecord, p: Point, slop: number): boolean {
  const path = pathOf(stroke);
  const reach = stroke.size / 2 + slop;
  const near = (q: Point): boolean => path.some((point, i) => distanceToSegment(q, path[Math.max(0, i - 1)], point) <= reach);
  return near(p) || (stroke.mirrorAt !== null && near({ x: stroke.mirrorAt * 2 - p.x, y: p.y }));
}

const KINDS: { [K in Look["kind"]]: Kind<Extract<Look, { kind: K }>> } = {
  sticker: {
    load: ({ id }) => loadSticker(id),
    coats: ({ id, color }) => [{ finish: {}, draw: (ctx) => { ctx.imageSmoothingQuality = "high"; stickerArt(id, color)(ctx, STICKER.w); } }],
    hit: (_look, p, slop) => inside(grow(STICKER, slop), p),
    takesColor: ({ id }) => isLetter(id),
  },
  shape: {
    coats: (look) => [{ finish: shapeFinish, whole: true, draw: (ctx) => drawShape(ctx, look) }],
    hit(look, p, slop) {
      const ctx = shapeProbe(look, slop);
      return ctx.isPointInStroke(p.x, p.y) || (look.filled && ctx.isPointInPath(p.x, p.y));
    },
    surrounds: (look, p) => shapeProbe(look, 0).isPointInPath(p.x, p.y),
    takesColor: () => true,
  },
  stroke: {
    coats: (look) => [{ finish: brushFor(look), draw: (ctx) => redrawStroke(ctx, brushFor(look), look) }],
    hit: onStroke,
    takesColor: (look) => !brushFor(look).ownColor,
  },
  fill: {
    coats({ fill, color, runs, bounds }) {
      const region = fromRuns(runs, bounds, WIDTH, HEIGHT);
      const paint = (creep: number) => (ctx: CanvasRenderingContext2D): void => {
        const area = grow(bounds, creep);
        const picture = colorIn(regionPicture(region, WIDTH, HEIGHT, creep), (c) => FILLS[fill].style(c, color, bounds), area);
        ctx.drawImage(picture, area.x, area.y);
      };
      return [
        { finish: {}, draw: paint(0) },
        { finish: { blend: "destination-over" }, draw: paint(CREEP) },
      ];
    },
    hit({ runs }, p) {
      const [x, y] = [Math.floor(p.x), Math.floor(p.y)];
      for (let i = 0; i < runs.length; i += 3) if (runs[i] === y && x >= runs[i + 1] && x < runs[i + 2]) return true;
      return false;
    },
    takesColor: () => true,
  },
  picture: {
    load: ({ blob }) => loadPicture(blob),
    coats: ({ blob, box }) => [{ finish: {}, draw: (ctx) => { ctx.imageSmoothingQuality = "high"; ctx.drawImage(pictureFor(blob), box.x, box.y); } }],
    hit: ({ box }, p) => inside(box, p),
    takesColor: () => false,
  },
};

/** What a mark's kind knows, for any mark. */
export function kindOf(look: Look): Kind<Look> {
  return KINDS[look.kind] as Kind<Look>;
}

/** The color a mark is drawn in, if it can be changed. */
export function colorOf(look: Look): string | null {
  return "color" in look && kindOf(look).takesColor(look) ? look.color : null;
}

// ---------- Making marks ----------

/** Shapes have the feel of crayon. */
export const shapeFinish: Finish = { holes: BRUSHES.crayon.holes, tone: BRUSHES.crayon.tone };

export function drawShape(ctx: CanvasRenderingContext2D, { shape, color, filled, line, box }: ShapeLook): void {
  ctx.lineWidth = line;
  ctx.lineJoin = "round";
  ctx.strokeStyle = filled ? shade(color, -0.35) : color;
  ctx.fillStyle = color;
  ctx.beginPath();
  SHAPES[shape].path(ctx, box);
  if (filled) ctx.fill();
  ctx.stroke();
}

function mark(look: Look, box: Rect, margin: number, at = whereDrawn(box)): Mark {
  return { look, box, margin, at, cuts: [], wobbles: [] };
}

export function stickerMark(look: StickerLook, { x, y }: Point, size: number): Mark {
  return mark(look, STICKER, 25, { x, y, size, angle: 0, flipped: false });
}

export function shapeMark(look: ShapeLook): Mark {
  return mark(look, look.box, look.line);
}

export function strokeMark(stroke: StrokeRecord): Mark {
  const look: StrokeLook = { kind: "stroke", ...stroke };
  const { mirrorAt, size } = stroke;
  const path = pathOf(stroke);
  const xs = path.map((p) => p.x);
  if (mirrorAt !== null) xs.push(...xs.map((x) => mirrorAt * 2 - x));
  const ys = path.map((p) => p.y);
  const [x, y] = [lowest(xs), lowest(ys)];
  const box = grow({ x, y, w: -lowest(xs.map((v) => -v)) - x, h: -lowest(ys.map((v) => -v)) - y }, size / 2);
  return mark(look, box, brushFor(stroke).reach * size + 3);
}

export function fillMark(region: Region, fill: FillLook["fill"], color: string): Mark {
  const { bounds } = region;
  return mark({ kind: "fill", fill, color, bounds, runs: toRuns(region, WIDTH) }, bounds, CREEP);
}

export function pictureMark(blob: Blob, box: Rect = FULL_PAGE): Mark {
  const look: PictureLook = { kind: "picture", blob, box };
  return mark(look, box, 0);
}

/** Math.min(...list) fails on very long lists, and a long scribble has many points. */
function lowest(list: number[]): number {
  return list.reduce((least, v) => Math.min(least, v), Infinity);
}
