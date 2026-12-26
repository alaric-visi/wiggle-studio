import { FULL_PAGE, WIDTH } from "../config.ts";
import { makeCanvas, toPng } from "../dom.ts";
import { pictureMark } from "../marks/kinds.ts";
import type { Mark } from "../marks/mark.ts";
import { loadMarks, paintMarks } from "../marks/render.ts";
import { around } from "../rect.ts";
import type { Page, Point } from "../types.ts";
import { changeInk } from "./edit.ts";
import { makePage, openBlank } from "./page.ts";

const PAGES = 10;
const GROUND = 880;
const RADIUS = 92;

/** Draw something around 0,0 and make it a mark at a place on the page. */
async function markAt({ x, y }: Point, draw: (ctx: CanvasRenderingContext2D) => void): Promise<Mark> {
  const box = around(Math.round(x), Math.round(y), Math.round(RADIUS * 1.35));
  const ctx = makeCanvas(box.w, box.h);
  ctx.translate(box.w / 2, box.h / 2);
  draw(ctx);
  return pictureMark(await toPng(ctx.canvas), box);
}

/** The ball and its shadow, as two marks, so that a child can pick up either. */
function ballAt(page: number): Promise<Mark[]> {
  const t = page / PAGES;
  const x = 240 + t * (WIDTH - 560);
  const height = Math.abs(Math.sin(t * Math.PI * 2));
  // Squashed as it nears the ground, stretched as it flies
  const squash = height < 0.2 ? 1 - (0.2 - height) * 1.1 : 1 + (1 - height) * 0.08;
  return Promise.all([
    markAt({ x, y: GROUND + 6 }, (c) => {
      c.fillStyle = `rgb(20 60 40 / ${0.38 - height * 0.22})`;
      c.beginPath();
      c.ellipse(0, 0, RADIUS * (1.05 - height * 0.45), 17, 0, 0, Math.PI * 2);
      c.fill();
    }),
    markAt({ x, y: GROUND - RADIUS * squash - height * 500 }, (c) => drawBall(c, t, squash)),
  ]);
}

function drawBall(c: CanvasRenderingContext2D, t: number, squash: number): void {
  c.scale(1 / squash, squash);
  const skin = c.createRadialGradient(-34, -38, 8, 0, 0, RADIUS);
  skin.addColorStop(0, "#FFB3A2");
  skin.addColorStop(0.45, "#FF5B4A");
  skin.addColorStop(1, "#BF2A2E");
  c.fillStyle = skin;
  c.beginPath();
  c.arc(0, 0, RADIUS, 0, Math.PI * 2);
  c.fill();

  // A stripe that rolls round
  c.save();
  c.clip();
  c.rotate(t * Math.PI * 4);
  c.strokeStyle = "#FFC93C";
  c.lineWidth = 34;
  c.beginPath();
  c.moveTo(-RADIUS, 18);
  c.quadraticCurveTo(0, -26, RADIUS, 18);
  c.stroke();
  c.restore();

  c.lineWidth = 8;
  c.strokeStyle = "#1D2B5A";
  c.beginPath();
  c.arc(0, 0, RADIUS, 0, Math.PI * 2);
  c.stroke();
  c.rotate(-0.6);
  c.fillStyle = "rgb(255 255 255 / .8)";
  c.beginPath();
  c.ellipse(0, -62, 27, 13, 0, 0, Math.PI * 2);
  c.fill();
}

/** The bouncy ball shown on a first visit. */
export async function sampleMovie(): Promise<Page[]> {
  const pages: Page[] = [];
  for (let i = 0; i < PAGES; i++) {
    const page = makePage("meadow");
    const marks = await ballAt(i);
    await loadMarks(marks);
    openBlank(page);
    changeInk(page, marks, (ctx) => paintMarks(ctx, marks, FULL_PAGE));
    pages.push(page);
  }
  return pages;
}
