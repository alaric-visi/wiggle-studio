import type { Pixels } from "./types.ts";

export type PixelSceneId = "meadow" | "night" | "space" | "beach" | "sea" | "city" | "snow" | "volcano";

/** Draws a scene in units that suit any grid: x runs 0 to 32 and y runs 0 to 20. */
class ScenePainter {
  readonly pixels: Pixels;
  readonly width: number;
  readonly height: number;
  /** Squares per unit: 1 on the chunky grid, 4 on the tiny one. */
  readonly unit: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Int32Array(width * height);
    this.unit = width / 32;
  }

  /** Color every square for which pick returns a color. */
  paint(pick: (x: number, y: number, column: number, row: number) => number | undefined): void {
    for (let row = 0; row < this.height; row++) {
      for (let column = 0; column < this.width; column++) {
        const color = pick((column + 0.5) / this.unit, (row + 0.5) / this.unit, column, row);
        if (color !== undefined) this.pixels[row * this.width + column] = color;
      }
    }
  }

  /** Bands of color from top to bottom, with a checkered row where they meet. */
  sky(colors: number[], bottom = 20): void {
    const rows = Math.round(bottom * this.unit);
    const band = rows / colors.length;
    this.paint((_x, _y, column, row) => {
      if (row >= rows) return undefined;
      const i = Math.floor(row / band);
      const nearEdge = Math.floor((row + 1) / band) > i && i + 1 < colors.length;
      return colors[nearEdge && (column + row) % 2 ? i + 1 : i];
    });
  }

  rect(left: number, top: number, width: number, height: number, color: number): void {
    this.paint((x, y) => (x > left && x < left + width && y > top && y < top + height ? color : undefined));
  }

  oval(cx: number, cy: number, rx: number, ry: number, color: number): void {
    this.paint((x, y) => (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 ? color : undefined));
  }

  /** Everything below a curve. */
  ground(top: (x: number) => number, color: number): void {
    this.paint((x, y) => (y > top(x) ? color : undefined));
  }

  /** Single squares scattered the same way every time. */
  specks(top: number, bottom: number, chance: number, colors: number[]): void {
    this.paint((_x, y, column, row) => {
      if (y < top || y > bottom) return undefined;
      const n = scatter(column, row);
      return n < chance ? colors[Math.floor((n / chance) * colors.length)] : undefined;
    });
  }
}

/** A number from 0 to 1 that looks random but is always the same for a square. */
function scatter(x: number, y: number): number {
  let n = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32;
}

function cloud(p: ScenePainter, x: number, y: number, color: number): void {
  p.oval(x, y, 3, 1.1, color);
  p.oval(x - 0.6, y - 0.9, 1.5, 1.2, color);
}

function pine(p: ScenePainter, x: number, base: number): void {
  p.rect(x - 0.5, base - 1, 1, 1.5, 0x8b5a2b);
  for (const [top, half] of [[2.6, 2.5], [4.2, 2], [5.8, 1.5]]) {
    p.paint((px, py) => {
      const down = py - (base - top - 1);
      return down > 0 && down < 2.4 && Math.abs(px - x) < (down / 2.4) * half
        ? (down < 0.9 ? 0xffffff : 0x1c8a50) : undefined;
    });
  }
}

const PAINTERS: Record<PixelSceneId, { name: string; paint: (p: ScenePainter) => void }> = {
  meadow: {
    name: "Meadow",
    paint(p) {
      p.sky([0x7cc8f7, 0xa9ddfb, 0xd3effd], 15);
      cloud(p, 7, 4.5, 0xffffff);
      cloud(p, 23, 3, 0xffffff);
      p.ground((x) => 12.5 + Math.sin(x / 4) * 1.6, 0x7ed491);
      p.ground((x) => 15 + Math.sin(x / 6 + 2) * 1.2, 0x2fb86e);
      p.specks(17, 20, 0.05, [0xffffff, 0xffc93c, 0xff7eb6, 0x1c8a50]);
    },
  },
  night: {
    name: "Night",
    paint(p) {
      p.sky([0x141b45, 0x1f2a63, 0x34408a]);
      p.specks(0, 12, 0.03, [0xffffff, 0xffe9c9, 0xa9ddfb]);
      p.paint((x, y) => (Math.hypot(x - 25, y - 5) < 3 && Math.hypot(x - 23.6, y - 4.2) > 2.6 ? 0xffe9a8 : undefined));
      p.ground((x) => 14 + Math.sin(x / 5 + 1) * 1.5, 0x17424f);
      p.ground((x) => 16.5 + Math.sin(x / 7 + 4), 0x0f2e3d);
    },
  },
  space: {
    name: "Space",
    paint(p) {
      p.sky([0x0d0b26, 0x15103a, 0x1e1650]);
      p.specks(0, 20, 0.035, [0xffffff, 0xffc93c, 0xa9ddfb, 0xff7eb6]);
      const ring = (x: number, y: number): number => ((x - 25) / 5.6) ** 2 + ((y - 14 + (x - 25) * 0.25) / 1.3) ** 2;
      p.oval(25, 14, 3.4, 3.4, 0xa259ff);
      p.paint((x, y) => (Math.hypot(x - 25, y - 14) < 3.4 && y > 14.8 ? 0x7a3bd1 : undefined));
      p.paint((x, y) => {
        const r = ring(x, y);
        const behind = Math.hypot(x - 25, y - 14) < 3.4 && y - 14 + (x - 25) * 0.25 < 0;
        return r < 1 && r > 0.5 && !behind ? 0xffc93c : undefined;
      });
      p.oval(6, 5, 1.6, 1.6, 0xff8f6b);
    },
  },
  beach: {
    name: "Beach",
    paint(p) {
      p.sky([0x7cc8f7, 0xa9ddfb, 0xffe9c9], 10);
      p.oval(25, 4.5, 2.4, 2.4, 0xffc93c);
      p.rect(0, 9, 32, 11, 0x3a8dff);
      p.rect(0, 12, 32, 8, 0x5fb4ff);
      p.specks(9, 14, 0.06, [0xffffff, 0xa9ddfb]);
      p.ground((x) => 14.2 + Math.sin(x / 3) * 0.6, 0xffffff);
      p.ground((x) => 15.2 + Math.sin(x / 3) * 0.6, 0xf7d58b);
      p.specks(17, 20, 0.05, [0xe0b562, 0xff7eb6, 0xffffff]);
    },
  },
  sea: {
    name: "Under the sea",
    paint(p) {
      p.sky([0x5fc6f2, 0x3a9fe6, 0x2a7bd0, 0x205cae]);
      p.ground((x) => 17 + Math.sin(x / 4) * 0.7, 0xe8c67a);
      p.specks(18, 20, 0.06, [0xc9a052, 0xffffff]);
      for (const [x, tall, color] of [[4, 8, 0x1c8a50], [6, 5, 0x2fb86e], [27, 9, 0x1c8a50], [29, 6, 0x2fb86e]]) {
        p.paint((px, py) => (py > 17.5 - tall && py < 18 && Math.abs(px - x - Math.sin(py) * 0.7) < 0.55 ? color : undefined));
      }
      p.oval(20, 17.5, 1.8, 1.2, 0xff7eb6);
      for (const [x, y] of [[11, 4], [12, 7], [10.5, 10], [22, 5], [23, 8]]) p.oval(x, y, 0.55, 0.55, 0xc9ecfb);
    },
  },
  city: {
    name: "City",
    paint(p) {
      p.sky([0x4b3b8f, 0x9a55a8, 0xf07f7a, 0xffb75e], 18);
      const building = (x: number, width: number, top: number, color: number, light: number): void => {
        p.rect(x, top, width, 18 - top, color);
        for (let wy = top + 1; wy < 16.5; wy += 2) {
          for (let wx = x + 1; wx < x + width - 0.5; wx += 2) {
            if (scatter(wx * 3, wy * 5) < 0.65) p.rect(wx, wy, 1, 1, light);
          }
        }
      };
      building(1, 5, 9, 0x4a4f8c, 0xffc93c);
      building(12, 5, 6, 0x4a4f8c, 0xffc93c);
      building(24, 5, 8, 0x4a4f8c, 0xffc93c);
      building(5, 7, 5, 0x2b3468, 0xffe08a);
      building(16, 7, 10, 0x2b3468, 0xffe08a);
      building(28, 5, 11, 0x2b3468, 0xffe08a);
      p.rect(0, 17, 32, 3, 0x59617f);
      p.paint((x, y) => (y > 18 && y < 19 && x % 4 < 2 ? 0xffffff : undefined));
    },
  },
  snow: {
    name: "Snow",
    paint(p) {
      p.sky([0x8fb8dc, 0xb5d4ec, 0xd8eaf6]);
      p.ground((x) => 11.5 + Math.sin(x / 5 + 1) * 1.8, 0xc3d9ec);
      pine(p, 5, 15);
      pine(p, 26, 14.5);
      p.ground((x) => 14.5 + Math.sin(x / 6 + 3), 0xf4faff);
      pine(p, 21, 17.5);
      p.specks(0, 14, 0.04, [0xffffff]);
    },
  },
  volcano: {
    name: "Volcano",
    paint(p) {
      p.sky([0x5a2a52, 0xa63d4f, 0xf0763e, 0xffb14a], 17);
      cloud(p, 17, 2.4, 0x6b5a70);
      cloud(p, 13.5, 3.6, 0x857388);
      p.paint((x, y) => (y > 5 && Math.abs(x - 16) < 2 + (y - 5) * 0.75 ? 0x5b3a3f : undefined));
      p.paint((x, y) => {
        const drip = 7.5 + Math.abs(Math.sin(x * 1.7)) * 4;
        return y > 5 && y < drip && Math.abs(x - 16) < 2 + (y - 5) * 0.75 ? (y < 6 ? 0xffc93c : 0xff5b4a) : undefined;
      });
      p.ground((x) => 16.5 + Math.sin(x / 3) * 0.5, 0x3b2430);
      p.specks(17.5, 20, 0.05, [0xff5b4a, 0x5b3a3f]);
    },
  },
};

export const SCENES = (Object.keys(PAINTERS) as PixelSceneId[]).map((id) => ({ id, name: PAINTERS[id].name }));

export const isScene = (id: unknown): id is PixelSceneId => typeof id === "string" && Object.hasOwn(PAINTERS, id);

const cache = new Map<string, Pixels>();

/** A scene drawn for the given grid. Shared, so copy it before changing it. */
export function scenePixels(id: PixelSceneId, width: number, height: number): Pixels {
  const key = `${id}-${width}`;
  let pixels = cache.get(key);
  if (!pixels) {
    const painter = new ScenePainter(width, height);
    PAINTERS[id].paint(painter);
    pixels = painter.pixels;
    cache.set(key, pixels);
  }
  return pixels;
}
