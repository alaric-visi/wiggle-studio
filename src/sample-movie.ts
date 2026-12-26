import { WIDTH } from "./config";
import { makeFrame } from "./frame";
import type { Frame } from "./types";

const PAGES = 10;
const GROUND = 430;
const RADIUS = 44;
const SUN = { x: 700, y: 80 };

function drawScene(c: CanvasRenderingContext2D, page: number): void {
  // Grass
  c.fillStyle = "#2FB86E";
  c.fillRect(0, GROUND, WIDTH, 70);

  // Sun, with slowly turning rays
  c.fillStyle = "#FFC93C";
  c.beginPath();
  c.arc(SUN.x, SUN.y, 44, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#FFC93C";
  c.lineWidth = 6;
  c.lineCap = "round";
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray * Math.PI) / 4 + page * 0.08;
    c.beginPath();
    c.moveTo(SUN.x + Math.cos(angle) * 58, SUN.y + Math.sin(angle) * 58);
    c.lineTo(SUN.x + Math.cos(angle) * 78, SUN.y + Math.sin(angle) * 78);
    c.stroke();
  }

  // Ball, squashed as it nears the ground
  const t = page / PAGES;
  const x = 120 + t * 520;
  const height = Math.abs(Math.sin(t * Math.PI * 2));
  const squash = height < 0.2 ? 1 - (0.2 - height) * 0.9 : 1;
  const y = GROUND - RADIUS * squash - height * 260;
  c.save();
  c.translate(x, y);
  c.scale(1 / squash, squash);
  c.fillStyle = "#FF5B4A";
  c.beginPath();
  c.arc(0, 0, RADIUS, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = "#1D2B5A";
  c.stroke();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(-14, -14, 10, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Shadow
  c.fillStyle = "rgba(29,43,90,.18)";
  c.beginPath();
  c.ellipse(x, 440, 40 * (1 - height * 0.5), 8, 0, 0, Math.PI * 2);
  c.fill();
}

/** The bouncy ball shown on a first visit. */
export function sampleMovie(): Frame[] {
  return Array.from({ length: PAGES }, (_, page) => {
    const frame = makeFrame();
    drawScene(frame.ctx, page);
    return frame;
  });
}
