import { shade } from "../color.ts";
import { makeCanvas } from "../dom.ts";
import { between, pick, type Random } from "../random.ts";
import type { Point } from "../types.ts";
import type { Finish } from "./layer.ts";

/** A place along a stroke. Pressure runs from 0 to 1. */
export interface Dab extends Point {
  pressure: number;
}

/** What a brush has to draw with. */
export interface Pen {
  readonly ctx: CanvasRenderingContext2D;
  readonly color: string;
  readonly size: number;
  readonly random: Random;
  /** The direction of travel, smoothed, as a unit vector. */
  readonly direction: Point;
}

/** Draws the next bit of a stroke. */
export type DrawStep = (from: Dab, to: Dab) => void;

export interface Brush extends Finish {
  label: string;
  /** Small, medium and big, in paper pixels. */
  sizes: readonly [number, number, number];
  /** Distance between steps, as a share of the size. */
  spacing: number;
  /** How far from the line it can paint, as a share of the size. */
  reach: number;
  /** Keeps painting while held still, like a spray can. */
  flows?: boolean;
  /** Ignores the chosen color. */
  ownColor?: boolean;
  /** Start a stroke. The step it returns can remember things from one call to the next. */
  begin(pen: Pen): DrawStep;
}

function line(ctx: CanvasRenderingContext2D, from: Point, to: Point, width: number, style: string): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, style: string): void {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw underneath what the stroke has already painted. */
function behind(ctx: CanvasRenderingContext2D, paint: () => void): void {
  ctx.globalCompositeOperation = "destination-over";
  paint();
  ctx.globalCompositeOperation = "source-over";
}

/** A point further along the direction of travel. */
function along(p: Point, direction: Point, distance: number): Point {
  return { x: p.x + direction.x * distance, y: p.y + direction.y * distance };
}

/** A point beside another: `across` pixels to the side of the direction of travel. */
function beside(p: Point, direction: Point, across: number): Point {
  return { x: p.x - direction.y * across, y: p.y + direction.x * across };
}

/** A random point in a circle, evenly spread. */
function scatter(p: Point, radius: number, random: Random): Point {
  const angle = random() * Math.PI * 2;
  const distance = Math.sqrt(random()) * radius;
  return { x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance };
}

/** A soft round dab, ready to be drawn at any size. */
function softDab(color: string, opacity: number): HTMLCanvasElement {
  const ctx = makeCanvas(128, 128);
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, shade(color, 0, opacity));
  glow.addColorStop(0.5, shade(color, 0, opacity * 0.4));
  glow.addColorStop(1, shade(color, 0, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  return ctx.canvas;
}

function stampAt(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, p: Point, radius: number): void {
  ctx.drawImage(sprite, p.x - radius, p.y - radius, radius * 2, radius * 2);
}

/** A four-pointed twinkle. */
function twinkle(ctx: CanvasRenderingContext2D, p: Point, radius: number, angle: number, style: string): void {
  ctx.fillStyle = style;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? radius * 0.28 : radius;
    const a = angle + (i * Math.PI) / 4;
    ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
  }
  ctx.fill();
}

/** A tapering strand, such as a hair or a blade of grass, that bends to one side. */
function strand(ctx: CanvasRenderingContext2D, root: Point, tip: Point, width: number, bend: number, style: string): void {
  const length = Math.hypot(tip.x - root.x, tip.y - root.y) || 1;
  const nx = -(tip.y - root.y) / length;
  const ny = (tip.x - root.x) / length;
  const mx = (root.x + tip.x) / 2 + nx * bend;
  const my = (root.y + tip.y) / 2 + ny * bend;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.quadraticCurveTo(mx + nx * width * 2, my + ny * width * 2, tip.x, tip.y);
  ctx.quadraticCurveTo(mx - nx * width * 2, my - ny * width * 2, root.x, root.y);
  ctx.fill();
}

const RAINBOW = ["#FF4D4D", "#FF9A2E", "#FFD93B", "#46C96B", "#35B6F2", "#5B6CFF", "#B265F5"];

export const BRUSHES = {
  crayon: {
    label: "Crayon", sizes: [18, 34, 64], spacing: 0.12, reach: 0.65,
    holes: "crayonHoles", tone: "waxTone",
    begin: ({ ctx, color, size, random }) => (from, to) => {
      line(ctx, from, to, size * 0.86, color);
      // Crumbs of wax along both sides give it a rough edge.
      for (let i = 0; i < 4; i++) {
        const angle = random() * Math.PI * 2;
        const distance = size * between(random, 0.36, 0.45);
        dot(ctx, to.x + Math.cos(angle) * distance, to.y + Math.sin(angle) * distance, size * between(random, 0.03, 0.08), color);
      }
    },
  },
  pencil: {
    label: "Pencil", sizes: [6, 11, 20], spacing: 0.3, reach: 0.8,
    holes: "pencilHoles", opacity: 0.94,
    begin: ({ ctx, color, size, random }) => (from, to) => {
      const width = size * (0.45 + 0.55 * to.pressure);
      line(ctx, from, to, width, color);
      const wander = (random() - 0.5) * size * 0.4;
      line(ctx, { x: from.x + wander, y: from.y + wander }, { x: to.x + wander, y: to.y + wander }, width * 0.4, color);
    },
  },
  felt: {
    label: "Felt tip", sizes: [10, 24, 54], spacing: 0.15, reach: 0.6,
    begin: ({ ctx, color, size }) => (from, to) => line(ctx, from, to, size, color),
  },
  paint: {
    label: "Paint", sizes: [28, 56, 110], spacing: 0.08, reach: 0.65,
    begin({ ctx, color, size, random, direction }) {
      const count = Math.round(12 + size / 5);
      const bristles = Array.from({ length: count }, (_, i) => ({
        across: ((i + random()) / count - 0.5) * size * 0.96,
        // Some bristles reach further ahead, for ragged ends.
        ahead: between(random, 0.05, 0.42) * size,
        width: between(random, 0.03, 0.09) * size,
        style: shade(color, between(random, -0.24, 0.3)),
      })).sort(() => random() - 0.5);
      const base = shade(color, -0.05);
      let before: Point[] | null = null;
      return (from, to) => {
        // The brush head spreads out as it is pressed.
        const spread = 0.62 + 0.38 * to.pressure;
        const now = bristles.map((b) => beside(along(to, direction, b.ahead), direction, b.across * spread));
        const last = before ?? bristles.map((b) => beside(along(from, direction, -b.ahead), direction, b.across * spread));
        bristles.forEach((b, i) => line(ctx, last[i], now[i], b.width, b.style));
        behind(ctx, () => line(ctx, from, to, size * 0.8 * spread, base));
        before = now;
      };
    },
  },
  water: {
    label: "Water", sizes: [44, 88, 160], spacing: 0.06, reach: 0.65,
    opacity: 0.66, holes: "waterHoles", tone: "washTone", blend: "multiply",
    begin({ ctx, color, size, random }) {
      const edge = shade(color, -0.3);
      const wash = shade(color, 0.22);
      let wobble = 1;
      return (from, to) => {
        wobble += (between(random, 0.86, 1.08) - wobble) * 0.15;
        const width = size * wobble;
        // Pigment gathers at the edge: a dark line underneath, a pale wash on top.
        line(ctx, from, to, width * 0.93, wash);
        behind(ctx, () => line(ctx, from, to, width, edge));
      };
    },
  },
  spray: {
    label: "Spray", sizes: [60, 110, 190], spacing: 0.1, reach: 0.65, flows: true,
    begin({ ctx, color, size, random }) {
      const mist = softDab(color, 0.09);
      return (_from, to) => {
        stampAt(ctx, mist, to, size * 0.55);
        ctx.fillStyle = color;
        for (let i = 0; i < size * 0.22; i++) {
          const p = scatter(to, size * 0.5, random);
          const width = between(random, 1.2, 3.6);
          ctx.fillRect(p.x, p.y, width, width);
        }
      };
    },
  },
  rainbow: {
    label: "Rainbow", sizes: [36, 70, 130], spacing: 0.06, reach: 0.65, tone: "paperTone", ownColor: true,
    begin({ ctx, size, direction }) {
      const band = size / RAINBOW.length;
      let before: Point[] | null = null;
      return (from, to) => {
        if (Math.hypot(to.x - from.x, to.y - from.y) < 1) {
          // Just a tap: a rainbow target
          RAINBOW.forEach((style, i) => dot(ctx, to.x, to.y, size * 0.5 * (1 - i / RAINBOW.length), style));
          return;
        }
        const edges = (p: Point): Point[] => Array.from({ length: RAINBOW.length + 1 }, (_, i) => beside(p, direction, i * band - size / 2));
        const now = edges(to);
        const last = before ?? edges(from);
        ctx.lineWidth = 1;
        RAINBOW.forEach((style, i) => {
          ctx.fillStyle = ctx.strokeStyle = style;
          ctx.beginPath();
          for (const p of [last[i], now[i], now[i + 1], last[i + 1]]) ctx.lineTo(p.x, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke(); // covers the hairline between one piece and the next
        });
        before = now;
      };
    },
  },
  glitter: {
    label: "Glitter", sizes: [40, 76, 140], spacing: 0.14, reach: 0.75,
    begin({ ctx, color, size, random }) {
      const styles = [-0.3, -0.1, 0, 0.25, 0.5, 0.8].map((amount) => shade(color, amount));
      return (_from, to) => {
        for (let i = 0; i < 12; i++) {
          const p = scatter(to, size * 0.5, random);
          dot(ctx, p.x, p.y, between(random, 1.2, 1.5 + size * 0.03), pick(random, styles));
        }
        for (let i = 0; i < 2; i++) {
          twinkle(ctx, scatter(to, size * 0.45, random), size * between(random, 0.05, 0.16), random() * Math.PI, pick(random, styles));
        }
      };
    },
  },
  neon: {
    label: "Neon", sizes: [12, 22, 40], spacing: 0.25, reach: 2.6,
    begin({ ctx, color, size }) {
      const glow = softDab(color, 0.13);
      const core = shade(color, 0.85);
      return (from, to) => {
        // Each part goes under the last: bright core, colored tube, then the glow.
        line(ctx, from, to, size * 0.45, core);
        behind(ctx, () => {
          line(ctx, from, to, size, color);
          stampAt(ctx, glow, to, size * 2.4);
        });
      };
    },
  },
  fur: {
    label: "Fur", sizes: [44, 84, 150], spacing: 0.07, reach: 0.95,
    begin({ ctx, color, size, random, direction }) {
      const styles = [-0.38, -0.24, -0.1, 0, 0.14, 0.3].map((amount) => shade(color, amount));
      const under = shade(color, -0.3);
      return (from, to) => {
        behind(ctx, () => line(ctx, from, to, size * 0.5, under));
        for (let i = 0; i < 7; i++) {
          const root = scatter(to, size * 0.34, random);
          // Hairs lie back along the stroke and fan out towards its edges.
          const lean = { x: (root.x - to.x) / size - direction.x * 0.3, y: (root.y - to.y) / size - direction.y * 0.3 };
          const length = size * between(random, 0.5, 0.95);
          const tip = { x: root.x + lean.x * length, y: root.y + lean.y * length };
          strand(ctx, root, tip, between(random, 1.2, 2.6), (random() - 0.5) * size * 0.14, pick(random, styles));
        }
      };
    },
  },
  bubbles: {
    label: "Bubbles", sizes: [50, 96, 170], spacing: 0.42, reach: 1,
    begin: ({ ctx, color, size, random }) => (_from, to) => {
      const { x, y } = scatter(to, size * 0.4, random);
      const radius = size * between(random, 0.1, 0.4);
      const inside = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.1, x, y, radius);
      inside.addColorStop(0, shade(color, 0.85, 0.25));
      inside.addColorStop(0.7, shade(color, 0.3, 0.35));
      inside.addColorStop(1, shade(color, 0, 0.75));
      ctx.fillStyle = inside;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      ctx.strokeStyle = shade(color, -0.15);
      ctx.stroke();
      ctx.lineWidth = Math.max(2, radius * 0.13);
      ctx.strokeStyle = "rgb(255 255 255 / .9)";
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.7, Math.PI * 1.08, Math.PI * 1.45);
      ctx.stroke();
      dot(ctx, x + radius * 0.4, y + radius * 0.42, radius * 0.08, "rgb(255 255 255 / .8)");
    },
  },
  grass: {
    label: "Grass", sizes: [50, 96, 170], spacing: 0.06, reach: 1.25,
    begin({ ctx, color, size, random }) {
      const styles = [-0.42, -0.28, -0.12, 0, 0.16, 0.32].map((amount) => shade(color, amount));
      return (_from, to) => {
        for (let i = 0; i < 3; i++) {
          const root = { x: to.x + (random() - 0.5) * size * 0.4, y: to.y + (random() + 0.4) * size * 0.2 };
          const height = size * between(random, 0.45, 1.05);
          const lean = (random() - 0.5) * size * 0.5;
          const style = pick(random, styles);
          strand(ctx, root, { x: root.x + lean, y: root.y - height }, size * between(random, 0.018, 0.045), lean * 0.3, style);
        }
        if (random() < 0.035) daisy(ctx, { x: to.x + (random() - 0.5) * size * 0.4, y: to.y - size * between(random, 0.3, 0.7) }, size * 0.075);
      };
    },
  },
} as const satisfies Record<string, Brush>;

function daisy(ctx: CanvasRenderingContext2D, p: Point, radius: number): void {
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    dot(ctx, p.x + Math.cos(angle) * radius, p.y + Math.sin(angle) * radius, radius * 0.62, "#FFFFFF");
  }
  dot(ctx, p.x, p.y, radius * 0.6, "#FFC93C");
}

export type BrushId = keyof typeof BRUSHES;

export const ERASER: Brush = {
  label: "Eraser", sizes: [30, 64, 130], spacing: 0.15, reach: 0.6, blend: "destination-out",
  begin: ({ ctx, size }) => (from, to) => line(ctx, from, to, size, "#000"),
};
