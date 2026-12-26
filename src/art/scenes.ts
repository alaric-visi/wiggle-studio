import { HEIGHT, WIDTH } from "../config.ts";
import { makeCanvas } from "../dom.ts";
import { between, pick, type Random, seeded } from "../random.ts";
import { texture } from "../drawing/textures.ts";

// Painted backgrounds. They sit behind the drawing, so rubbing out never harms
// them, and pages only store which one they use.

type Ctx = CanvasRenderingContext2D;

interface Scene {
  label: string;
  /** Paint the whole 1600×1000 paper. */
  paint(ctx: Ctx, random: Random): void;
}

// ---------- Building blocks ----------

function vertical(ctx: Ctx, top: number, bottom: number, ...colors: string[]): CanvasGradient {
  const fade = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => fade.addColorStop(i / (colors.length - 1), color));
  return fade;
}

function sky(ctx: Ctx, ...colors: string[]): void {
  ctx.fillStyle = vertical(ctx, 0, HEIGHT, ...colors);
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function circle(ctx: Ctx, x: number, y: number, radius: number, style: string | CanvasGradient): void {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function shape(ctx: Ctx, style: string | CanvasGradient, points: number[][]): void {
  ctx.fillStyle = style;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
}

function glow(ctx: Ctx, x: number, y: number, radius: number, rgb: string, strength = 1): void {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgb(${rgb} / ${strength})`);
  light.addColorStop(1, `rgb(${rgb} / 0)`);
  circle(ctx, x, y, radius, light);
}

/** The height of a rolling hillside at x. */
type Slope = (x: number) => number;

const rolling = (base: number, height: number, length: number, shift = 0): Slope => (x) =>
  base + Math.sin(x / length + shift) * height + Math.sin(x / (length * 0.43) + shift * 2) * height * 0.3;

function hill(ctx: Ctx, slope: Slope, ...colors: string[]): void {
  ctx.fillStyle = vertical(ctx, slope(WIDTH / 2) - 60, HEIGHT, ...colors);
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let x = 0; x <= WIDTH; x += 10) ctx.lineTo(x, slope(x));
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.fill();
}

function cloud(ctx: Ctx, x: number, y: number, size: number, top = "#FFFFFF", bottom = "#D6ECFB"): void {
  const puffs = [[-0.75, 0.08, 0.3], [-0.38, -0.12, 0.42], [0.08, -0.28, 0.52], [0.5, -0.06, 0.4], [0.84, 0.1, 0.27]];
  ctx.fillStyle = vertical(ctx, y - size * 0.8, y + size * 0.36, top, top, bottom);
  ctx.beginPath();
  for (const [dx, dy, r] of puffs) {
    ctx.moveTo(x + dx * size + r * size, y + dy * size);
    ctx.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  ctx.roundRect(x - size, y, size * 2.05, size * 0.36, size * 0.18);
  ctx.fill();
}

/** Many blades of grass along and below a slope. */
function grass(ctx: Ctx, random: Random, slope: Slope, count: number, height: number, colors: string[]): void {
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const x = random() * WIDTH;
    const depth = random() ** 1.6;
    const y = slope(x) + depth * (HEIGHT - slope(x));
    const tall = height * (0.5 + depth) * between(random, 0.6, 1.2);
    ctx.strokeStyle = pick(random, colors);
    ctx.lineWidth = 1.5 + depth * 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.quadraticCurveTo(x, y - tall * 0.5, x + (random() - 0.5) * tall * 0.8, y - tall);
    ctx.stroke();
  }
}

function flowers(ctx: Ctx, random: Random, slope: Slope, count: number): void {
  const petals = ["#FFFFFF", "#FF8FC0", "#FFC93C", "#B98BFF", "#FF7A6B"];
  for (let i = 0; i < count; i++) {
    const x = random() * WIDTH;
    const depth = random();
    const y = slope(x) + 20 + depth * (HEIGHT - slope(x) - 30);
    const size = 4 + depth * 9;
    const color = pick(random, petals);
    for (let p = 0; p < 5; p++) {
      const angle = (p * Math.PI * 2) / 5;
      circle(ctx, x + Math.cos(angle) * size, y + Math.sin(angle) * size * 0.8, size * 0.72, color);
    }
    circle(ctx, x, y, size * 0.6, color === "#FFC93C" ? "#E0701A" : "#FFC93C");
  }
}

function stars(ctx: Ctx, random: Random, count: number, bottom: number): void {
  for (let i = 0; i < count; i++) {
    const bright = random() ** 4;
    circle(ctx, random() * WIDTH, random() * bottom, 0.9 + bright * 3.2, `rgb(255 ${225 + random() * 30} ${205 + random() * 50} / ${0.35 + random() * 0.65})`);
  }
}

function roundTree(ctx: Ctx, random: Random, x: number, y: number, size: number, [dark, middle, light]: string[]): void {
  ctx.fillStyle = "#7A4A2A";
  ctx.fillRect(x - size * 0.07, y - size * 0.5, size * 0.14, size * 0.5);
  for (const [color, spread, lift, count] of [[dark, 0.42, 0, 14], [middle, 0.34, 0.06, 14], [light, 0.2, 0.2, 9]] as const) {
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const away = Math.sqrt(random()) * spread * size;
      circle(ctx, x + Math.cos(angle) * away - lift * size * 0.4, y - size * (0.82 + lift) + Math.sin(angle) * away * 0.8, size * between(random, 0.08, 0.17), color);
    }
  }
}

function pine(ctx: Ctx, x: number, y: number, size: number, dark: string, light: string, snow = false): void {
  shape(ctx, "#5E3A22", [[x - size * 0.05, y], [x + size * 0.05, y], [x + size * 0.05, y - size * 0.2], [x - size * 0.05, y - size * 0.2]]);
  for (let i = 0; i < 4; i++) {
    const bottom = y - size * (0.12 + i * 0.2);
    const top = bottom - size * 0.36;
    const half = size * (0.32 - i * 0.06);
    shape(ctx, dark, [[x, top], [x + half, bottom], [x - half, bottom]]);
    shape(ctx, light, [[x, top], [x - half * 0.1, bottom - size * 0.02], [x - half, bottom]]);
    if (snow) shape(ctx, "#FFFFFF", [[x, top], [x + half * 0.5, top + size * 0.18], [x + half * 0.2, top + size * 0.14], [x, top + size * 0.2], [x - half * 0.25, top + size * 0.14], [x - half * 0.5, top + size * 0.18]]);
  }
}

function ripples(ctx: Ctx, random: Random, top: number, bottom: number, count: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const depth = random();
    const x = random() * WIDTH;
    const y = top + depth * (bottom - top);
    const length = 14 + depth * 60;
    ctx.lineWidth = 1.5 + depth * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length / 2, y - 3 - depth * 7, x + length, y);
    ctx.stroke();
  }
}

// ---------- The scenes ----------

export const SCENES = {
  none: {
    label: "White",
    paint() {}, // drawScene does this one itself, as it needs no painting kept
  },

  meadow: {
    label: "Meadow",
    paint(ctx, random) {
      sky(ctx, "#6CC4FA", "#BDE7FF", "#F2FBFF");
      glow(ctx, 1330, 170, 330, "255 240 170", 0.9);
      circle(ctx, 1330, 170, 74, "#FFE066");
      cloud(ctx, 330, 190, 130);
      cloud(ctx, 860, 120, 90);
      cloud(ctx, 1130, 320, 75);
      hill(ctx, rolling(610, 60, 240, 1), "#A9DE9A", "#7CC77A");
      for (let i = 0; i < 9; i++) {
        const x = 60 + i * 190 + random() * 80;
        roundTree(ctx, random, x, rolling(610, 60, 240, 1)(x) + 16, 100 + random() * 50, ["#3F9A57", "#5DB868", "#93D982"]);
      }
      hill(ctx, rolling(700, 44, 300, 3), "#86D06F", "#4FAE55");
      const front = rolling(780, 32, 380, 5);
      hill(ctx, front, "#68C458", "#2F8F46");
      grass(ctx, random, front, 2600, 34, ["#3C9F4A", "#57B94F", "#86D85F", "#2B8344", "#A9E672"]);
      flowers(ctx, random, front, 85);
    },
  },

  beach: {
    label: "Beach",
    paint(ctx, random) {
      sky(ctx, "#4DB8F5", "#A9E3FF", "#FFF3D9");
      glow(ctx, 330, 190, 360, "255 236 160", 0.95);
      circle(ctx, 330, 190, 80, "#FFE27A");
      cloud(ctx, 960, 160, 125);
      cloud(ctx, 1380, 270, 80);
      ctx.fillStyle = vertical(ctx, 470, 800, "#1E7FC9", "#27A9D8", "#7FE3DC");
      ctx.fillRect(0, 470, WIDTH, 360);
      ripples(ctx, random, 480, 740, 190, "rgb(255 255 255 / .45)");
      hill(ctx, rolling(735, 16, 190, 2), "#FFFFFF", "#FFFFFF");
      hill(ctx, rolling(752, 16, 190, 2), "#D9B27A", "#D9B27A");
      const sand = rolling(772, 16, 190, 2);
      hill(ctx, sand, "#FFE6AE", "#EFC076");
      for (let i = 0; i < 2600; i++) {
        const x = random() * WIDTH;
        circle(ctx, x, sand(x) + 8 + random() * 240, between(random, 0.8, 2.4), random() < 0.5 ? "rgb(190 135 70 / .4)" : "rgb(255 255 255 / .55)");
      }
      palm(ctx, 1370, 850, 1);
      palm(ctx, 1500, 880, 0.76);
      starfish(ctx, 250, 890, 38);
      shell(ctx, 700, 920, 30);
      shell(ctx, 1010, 860, 22);
    },
  },

  sea: {
    label: "Under the sea",
    paint(ctx, random) {
      sky(ctx, "#4FD0E8", "#1C93CF", "#0F4F9C", "#0B2F6E");
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 9; i++) {
        const x = i * 200 - 60 + random() * 90;
        const width = 40 + random() * 90;
        shape(ctx, vertical(ctx, 0, 820, "rgb(190 255 255 / .34)", "rgb(190 255 255 / 0)"), [[x, 0], [x + width, 0], [x + width * 2 - 220, 820], [x - 220, 820]]);
      }
      ctx.globalCompositeOperation = "source-over";
      hill(ctx, rolling(800, 50, 210, 2), "#1C5E9F", "#123F7A");
      const floor = rolling(880, 24, 260, 4);
      hill(ctx, floor, "#F0D59A", "#B98F5A");
      for (let i = 0; i < 26; i++) seaweed(ctx, random, random() * WIDTH, 130 + random() * 230, floor);
      for (let i = 0; i < 13; i++) {
        const x = 40 + i * 125 + random() * 70;
        coral(ctx, random, x, floor(x) + 26, 70 + random() * 70, ["#FF7A8A", "#FF9F5A", "#C77BFF", "#FFD166"][i % 4]);
      }
      for (let i = 0; i < 80; i++) {
        const radius = between(random, 3, 17);
        const x = random() * WIDTH;
        const y = random() * 820;
        ctx.strokeStyle = "rgb(220 250 255 / .65)";
        ctx.lineWidth = 2;
        circle(ctx, x, y, radius, "rgb(220 250 255 / .12)");
        ctx.stroke();
        circle(ctx, x - radius * 0.35, y - radius * 0.35, radius * 0.22, "rgb(255 255 255 / .8)");
      }
    },
  },

  space: {
    label: "Space",
    paint(ctx, random) {
      sky(ctx, "#0A0C2C", "#1B1550", "#32206E");
      for (let i = 0; i < 34; i++) {
        const t = i / 34;
        glow(ctx, t * WIDTH, 720 - t * 520 + (random() - 0.5) * 240, 120 + random() * 220, ["150 80 220", "70 110 240", "230 90 170"][i % 3], 0.2);
      }
      stars(ctx, random, 1500, HEIGHT);
      for (let i = 0; i < 16; i++) {
        const x = random() * WIDTH;
        const y = random() * 760;
        const size = between(random, 10, 26);
        glow(ctx, x, y, size * 1.3, "255 255 255", 0.45);
        shape(ctx, "#FFFFFF", [[x, y - size], [x + size * 0.14, y - size * 0.14], [x + size, y], [x + size * 0.14, y + size * 0.14], [x, y + size], [x - size * 0.14, y + size * 0.14], [x - size, y], [x - size * 0.14, y - size * 0.14]]);
      }
      planet(ctx, 1290, 250, 128, "#FFB36B", "#B8486B", "#FFE0A8");
      planet(ctx, 260, 330, 58, "#7FE0E8", "#2B6CB8", null);
      const ground = rolling(870, 26, 260, 1);
      hill(ctx, ground, "#C9C4E0", "#6F689C");
      for (let i = 0; i < 20; i++) {
        const x = random() * WIDTH;
        const y = ground(x) + 24 + random() * 100;
        const r = between(random, 14, 56);
        ellipse(ctx, x, y, r, r * 0.34, "#7F78AC");
        ellipse(ctx, x, y + r * 0.08, r * 0.86, r * 0.25, "#5E5789");
      }
    },
  },

  snow: {
    label: "Snowy hills",
    paint(ctx, random) {
      sky(ctx, "#5E8FD9", "#A9CDF5", "#F3E8F5");
      for (const [x, height, half] of [[260, 420, 330], [720, 520, 420], [1240, 460, 380]]) {
        const top = 720 - height;
        shape(ctx, vertical(ctx, top, 720, "#8FA8D6", "#BCD0EE"), [[x - half, 720], [x, top], [x + half, 720]]);
        shape(ctx, "#7490C4", [[x, top], [x + half, 720], [x + half * 0.14, 720], [x + half * 0.05, top + height * 0.4]]);
        shape(ctx, "#FFFFFF", [[x, top], [x + half * 0.3, top + height * 0.3], [x + half * 0.13, top + height * 0.25], [x + half * 0.04, top + height * 0.36], [x - half * 0.1, top + height * 0.25], [x - half * 0.29, top + height * 0.29]]);
      }
      const back = rolling(680, 34, 230, 1);
      hill(ctx, back, "#EAF3FF", "#C6DAF5");
      for (let i = 0; i < 17; i++) {
        const x = i * 98 + random() * 50;
        pine(ctx, x, back(x) + 26, 150 + random() * 90, "#2C6B62", "#3F8A78", true);
      }
      hill(ctx, rolling(800, 36, 330, 4), "#FFFFFF", "#D3E3FA");
      pine(ctx, 150, 890, 330, "#235A55", "#38806F", true);
      pine(ctx, 1480, 910, 360, "#235A55", "#38806F", true);
      for (let i = 0; i < 420; i++) circle(ctx, random() * WIDTH, random() * HEIGHT, between(random, 1.5, 6), `rgb(255 255 255 / ${between(random, 0.45, 0.95)})`);
    },
  },

  jungle: {
    label: "Jungle",
    paint(ctx, random) {
      sky(ctx, "#C9F2B2", "#7FCF8D", "#2F8F62");
      glow(ctx, 800, 260, 620, "255 255 205", 0.75);
      for (const [color, count, width] of [["#5FB382", 13, 30], ["#3A8A62", 8, 46], ["#245F48", 5, 76]] as const) {
        for (let i = 0; i < count; i++) {
          const x = ((i + random() * 0.7) / count) * WIDTH;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.quadraticCurveTo(x + width * 0.3, 500, x - width * 0.4, 910);
          ctx.lineTo(x + width * 1.5, 910);
          ctx.quadraticCurveTo(x + width * 0.8, 500, x + width, 0);
          ctx.fill();
        }
      }
      ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        const x = random() * WIDTH;
        const wide = 160 + random() * 220;
        ctx.strokeStyle = "#2E7A48";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.quadraticCurveTo(x + wide / 2, 200 + random() * 260, x + wide, -10);
        ctx.stroke();
      }
      const floor = rolling(850, 20, 240, 2);
      hill(ctx, floor, "#4FA556", "#1F6B40");
      grass(ctx, random, floor, 1500, 46, ["#2F8547", "#4BAF55", "#1E6A3C", "#7CCB5C"]);
      for (let i = 0; i < 26; i++) {
        const x = random() * WIDTH;
        const fromTop = i % 2 === 0;
        const y = fromTop ? -10 : 1010;
        for (let leaf = -3; leaf <= 3; leaf++) {
          bigLeaf(ctx, x, y, (fromTop ? Math.PI / 2 : -Math.PI / 2) + leaf * 0.36 + (random() - 0.5) * 0.2, between(random, 110, 230), ["#2E9150", "#1F7544", "#54B45A"][Math.abs(leaf) % 3]);
        }
      }
      flowers(ctx, random, floor, 34);
    },
  },

  city: {
    label: "City night",
    paint(ctx, random) {
      sky(ctx, "#141B4D", "#4B3B8F", "#E77E8C", "#FFC58A");
      stars(ctx, random, 380, 460);
      glow(ctx, 1240, 200, 230, "255 246 210", 0.5);
      circle(ctx, 1240, 200, 66, "#FFF6D6");
      circle(ctx, 1264, 184, 11, "rgb(214 200 160 / .55)");
      circle(ctx, 1222, 222, 15, "rgb(214 200 160 / .55)");
      for (const [color, light, low, high, width] of [["#5A4A98", "rgb(255 220 150 / .4)", 250, 480, 88], ["#2B2B68", "#FFD36E", 170, 430, 124]] as const) {
        for (let x = -20; x < WIDTH; x += width + 6) {
          const height = between(random, low, high);
          const top = 880 - height;
          ctx.fillStyle = color;
          ctx.fillRect(x, top, width, height);
          if (random() < 0.4) shape(ctx, color, [[x, top], [x + width / 2, top - 50], [x + width, top]]);
          if (random() < 0.4) ctx.fillRect(x + width / 2 - 3, top - 90, 6, 90);
          for (let wy = top + 20; wy < 860; wy += 34) {
            for (let wx = x + 14; wx < x + width - 16; wx += 25) {
              if (random() < 0.58) continue;
              ctx.fillStyle = light;
              ctx.fillRect(wx, wy, 13, 18);
            }
          }
        }
      }
      ctx.fillStyle = vertical(ctx, 870, HEIGHT, "#4A4A78", "#28284E");
      ctx.fillRect(0, 870, WIDTH, 130);
      ctx.fillStyle = "#8C8CC0";
      ctx.fillRect(0, 870, WIDTH, 9);
      ctx.fillStyle = "#FFE08A";
      for (let x = 30; x < WIDTH; x += 150) ctx.fillRect(x, 936, 84, 9);
    },
  },

  castle: {
    label: "Castle",
    paint(ctx, random) {
      sky(ctx, "#8E7BEA", "#F6A8D8", "#FFE3C4");
      stars(ctx, random, 130, 320);
      cloud(ctx, 260, 230, 120, "#FFFFFF", "#F6C6E6");
      cloud(ctx, 1370, 180, 140, "#FFFFFF", "#F6C6E6");
      hill(ctx, rolling(650, 56, 230, 2), "#B5A5EC", "#9A8ADF");
      const wall = (x: number, y: number, w: number, h: number): void => {
        const side = ctx.createLinearGradient(x, 0, x + w, 0);
        side.addColorStop(0, "#FFF6FB");
        side.addColorStop(1, "#D5BBE6");
        ctx.fillStyle = side;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = "rgb(150 110 185 / .26)";
        for (let i = 0; i < (w * h) / 1500; i++) ctx.fillRect(x + random() * (w - 20), y + random() * (h - 10), 18, 8);
      };
      const tower = (x: number, y: number, w: number): void => {
        wall(x, y, w, 760 - y);
        for (let i = 0; i < 4; i++) wall(x - 8 + i * ((w + 16) / 4), y - 18, w / 6, 22);
        shape(ctx, vertical(ctx, y - w * 1.5, y - 16, "#FF8FC4", "#C04E9E"), [[x - 14, y - 16], [x + w / 2, y - w * 1.6], [x + w + 14, y - 16]]);
        shape(ctx, "#FFD257", [[x + w / 2, y - w * 1.6 - 50], [x + w / 2 + 50, y - w * 1.6 - 34], [x + w / 2, y - w * 1.6 - 18]]);
        ctx.fillStyle = "#6B4A9A";
        ctx.fillRect(x + w / 2 - 2, y - w * 1.6 - 50, 4, 54);
        ctx.beginPath();
        ctx.roundRect(x + w / 2 - 13, y + 46, 26, 48, [13, 13, 0, 0]);
        ctx.fillStyle = "#FFE08A";
        ctx.fill();
      };
      tower(735, 270, 120);
      wall(600, 520, 400, 240);
      for (let x = 600; x < 1000; x += 50) wall(x, 496, 30, 26);
      tower(540, 410, 96);
      tower(960, 410, 96);
      ctx.beginPath();
      ctx.roundRect(752, 620, 96, 150, [48, 48, 0, 0]);
      ctx.fillStyle = "#7A4A6E";
      ctx.fill();
      const front = rolling(770, 26, 330, 1);
      hill(ctx, front, "#A2E08C", "#4FAE6B");
      shape(ctx, vertical(ctx, 750, HEIGHT, "#FBE3B8", "#E5B77F"), [[752, 758], [848, 758], [1080, HEIGHT], [560, HEIGHT]]);
      grass(ctx, random, (x) => front(x) + (Math.abs(x - 810) < 290 ? 400 : 0), 1500, 28, ["#5CBB6E", "#83D47C", "#3E9C5E"]);
      for (const x of [90, 290, 1230, 1450]) roundTree(ctx, random, x, front(x) + 44, 210, ["#4C9E86", "#66BD94", "#A2E3B0"]);
    },
  },

  dinosaurs: {
    label: "Dino land",
    paint(ctx, random) {
      sky(ctx, "#FF9A5A", "#FFC77D", "#FFF0C2");
      for (let i = 0; i < 26; i++) glow(ctx, 1090 + (random() - 0.35) * 280 - i * 5, 255 - i * 9 + random() * 40, 55 + i * 4.5, "110 80 90", 0.32);
      shape(ctx, vertical(ctx, 260, 760, "#8C5560", "#A86F62"), [[720, 760], [1000, 270], [1140, 270], [1460, 760]]);
      shape(ctx, "#74434F", [[1140, 270], [1460, 760], [1190, 760], [1090, 420]]);
      ctx.fillStyle = vertical(ctx, 260, 640, "#FFE066", "#FF5B2E");
      ctx.beginPath();
      ctx.moveTo(990, 285);
      ctx.quadraticCurveTo(1070, 240, 1150, 285);
      ctx.quadraticCurveTo(1130, 380, 1160, 480);
      ctx.quadraticCurveTo(1126, 520, 1116, 420);
      ctx.quadraticCurveTo(1086, 360, 1076, 540);
      ctx.quadraticCurveTo(1050, 640, 1040, 480);
      ctx.quadraticCurveTo(1030, 360, 990, 285);
      ctx.fill();
      hill(ctx, rolling(690, 44, 250, 1), "#A9BE6C", "#7B9C55");
      for (let i = 0; i < 8; i++) {
        const x = 40 + i * 210 + random() * 60;
        pine(ctx, x, rolling(690, 44, 250, 1)(x) + 20, 120 + random() * 70, "#54803F", "#74A04E");
      }
      const front = rolling(800, 24, 300, 4);
      hill(ctx, front, "#8CBF5A", "#47803F");
      grass(ctx, random, front, 1700, 40, ["#5B9A45", "#7FBE55", "#3C7438", "#A7D566"]);
      palm(ctx, 180, 870, 1.05);
      palm(ctx, 1480, 890, 0.9);
    },
  },
} as const satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;

// ---------- Larger props ----------

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, style: string): void {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function bigLeaf(ctx: Ctx, x: number, y: number, angle: number, length: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.4, -length * 0.3, length, 0);
  ctx.quadraticCurveTo(length * 0.4, length * 0.3, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgb(255 255 255 / .2)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length * 0.92, 0);
  for (let i = 1; i < 6; i++) {
    const at = (length * i) / 7;
    ctx.moveTo(at, 0);
    ctx.lineTo(at + length * 0.1, -length * 0.1);
    ctx.moveTo(at, 0);
    ctx.lineTo(at + length * 0.1, length * 0.1);
  }
  ctx.stroke();
  ctx.restore();
}

function palm(ctx: Ctx, x: number, y: number, size: number): void {
  const topX = x - 90 * size;
  const topY = y - 400 * size;
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const px = x + (topX - x) * t ** 1.7;
    const py = y + (topY - y) * t;
    ellipse(ctx, px, py, (27 - t * 11) * size, 13 * size, i % 2 ? "#A8713F" : "#8A5A30");
  }
  for (const [angle, color] of [[-2.9, "#1F7D45"], [-0.25, "#1F7D45"], [0.35, "#2B9450"], [2.75, "#2B9450"], [-2.35, "#3FAE58"], [-0.8, "#3FAE58"], [-1.55, "#58C265"]] as const) {
    bigLeaf(ctx, topX, topY, angle, 220 * size, color);
  }
  for (const [dx, dy] of [[-12, 12], [14, 16], [2, 26]]) circle(ctx, topX + dx * size, topY + dy * size, 15 * size, "#7A4A2A");
}

function starfish(ctx: Ctx, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  for (const [color, width] of [["#D9583B", size * 0.62], ["#FF8A5C", size * 0.46]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5 - 1.3;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function shell(ctx: Ctx, x: number, y: number, size: number): void {
  for (let i = -3; i <= 3; i++) {
    const angle = -Math.PI / 2 + i * 0.32;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ellipse(ctx, size * 0.6, 0, size * 0.62, size * 0.19, i % 2 ? "#FFB9C9" : "#FFE3EA");
    ctx.restore();
  }
  circle(ctx, x, y, size * 0.24, "#F08FA8");
}

function seaweed(ctx: Ctx, random: Random, x: number, height: number, floor: Slope): void {
  ctx.strokeStyle = pick(random, ["#1F8F6B", "#2FB57A", "#17705E", "#5BC96F"]);
  ctx.lineCap = "round";
  const sway = random() * 6;
  const base = floor(x) + 20;
  let from = [x, base];
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    const to = [x + Math.sin(t * 6 + sway) * 18, base - t * height];
    ctx.lineWidth = 15 * (1 - t) + 3;
    ctx.beginPath();
    ctx.moveTo(from[0], from[1]);
    ctx.lineTo(to[0], to[1]);
    ctx.stroke();
    from = to;
  }
}

function coral(ctx: Ctx, random: Random, x: number, y: number, size: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const branch = (bx: number, by: number, angle: number, length: number, depth: number): void => {
    const ex = bx + Math.cos(angle) * length;
    const ey = by + Math.sin(angle) * length;
    ctx.lineWidth = 5 + depth * 4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (!depth) return;
    for (const turn of [-0.5, 0.5]) branch(ex, ey, angle + turn + (random() - 0.5) * 0.4, length * 0.72, depth - 1);
  };
  branch(x, y, -Math.PI / 2, size * 0.42, 3);
}

function planet(ctx: Ctx, x: number, y: number, radius: number, light: string, dark: string, ring: string | null): void {
  const halfRing = (start: number): void => {
    if (!ring) return;
    ctx.strokeStyle = ring;
    ctx.lineWidth = radius * 0.17;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.7, radius * 0.4, -0.3, start, start + Math.PI);
    ctx.stroke();
  };
  halfRing(Math.PI);
  const ball = ctx.createRadialGradient(x - radius * 0.4, y - radius * 0.4, radius * 0.1, x, y, radius);
  ball.addColorStop(0, light);
  ball.addColorStop(1, dark);
  circle(ctx, x, y, radius, ball);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgb(255 255 255 / .16)";
  for (let i = -3; i <= 3; i++) {
    ctx.lineWidth = radius * (0.05 + Math.abs(i % 2) * 0.07);
    ctx.beginPath();
    ctx.ellipse(x, y + i * radius * 0.28, radius * 1.2, radius * 0.16, -0.3, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  halfRing(0);
}

// ---------- Showing them ----------

/** Painted scenes, newest last, so that flipping between pages needs no repainting. */
const painted = new Map<SceneId, HTMLCanvasElement>();
const KEEP_PAINTED = 4;

function paintScene(id: SceneId): HTMLCanvasElement {
  const ctx = makeCanvas(WIDTH, HEIGHT);
  SCENES[id].paint(ctx, seeded(7));
  // A little paper texture, so that crayon and paint look at home on it.
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = texture("paperTone");
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  return ctx.canvas;
}

function paintedScene(id: SceneId): HTMLCanvasElement {
  const canvas = painted.get(id) ?? paintScene(id);
  painted.delete(id);
  painted.set(id, canvas);
  if (painted.size > KEEP_PAINTED) {
    const [oldest, old] = painted.entries().next().value!;
    painted.delete(oldest);
    old.width = 0; // frees its memory at once
  }
  return canvas;
}

/** Draw a scene for the tray, without pushing out the ones the movie is using. */
export function previewScene(ctx: Ctx, id: SceneId, width: number, height: number): void {
  if (id === "none" || painted.has(id)) {
    drawScene(ctx, id, width, height);
    return;
  }
  const canvas = paintScene(id);
  ctx.drawImage(canvas, 0, 0, width, height);
  canvas.width = 0;
}

export function drawScene(ctx: Ctx, id: SceneId, width: number, height: number): void {
  if (id === "none") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.drawImage(paintedScene(id), 0, 0, width, height);
  }
}
