import { previewScene, SCENES } from "../art/scenes.ts";
import { isLetter, LETTERS, showSticker } from "../art/stickers.ts";
import { SHEETS } from "../art/sticker-pictures.ts";
import { COLORS, THUMB_HEIGHT, THUMB_WIDTH } from "../config.ts";
import { all, byId, mark } from "../dom.ts";
import { type Brush, BRUSHES, type BrushId } from "../drawing/brushes.ts";
import { FILLS, type FillId } from "../drawing/fills.ts";
import { SHAPES, type ShapeId } from "../drawing/shapes.ts";
import { emit, on } from "../events.ts";
import { type Move, MOVES, type MoveId } from "../movie/magic.ts";
import { setScene, wipePage } from "../movie/pages.ts";
import { play } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import type { SceneId, SizeIndex, Tool } from "../types.ts";
import { drawBrushPreview } from "./brush-preview.ts";
import { type ChoiceGrid, choiceGrid, initSwitch } from "./choices.ts";
import { chooseSticker, moveSelected } from "./selection.ts";

// The tray beside the paper. It shows only what the current tool needs: each part
// of index.html's tray lists the tools it is for in data-for.

const keysOf = <K extends string>(record: Record<K, unknown>): K[] => Object.keys(record) as K[];

/** Change a setting, then let the interface catch up. */
function choose(change: Partial<typeof state>, sound = true): void {
  Object.assign(state, change);
  if (sound) play("tap");
  emit("tool");
}

function chooseTool(tool: Tool): void {
  emit("settle");
  choose({ tool });
}

// ---------- Brushes, fills and shapes ----------

const brushes = choiceGrid<BrushId>(
  byId("brushes"),
  keysOf(BRUSHES).map((id) => ({ id, label: BRUSHES[id].label, draw: (ctx) => drawBrushPreview(ctx, BRUSHES[id], state.color) })),
  { width: 144, height: 92, showLabels: true, look: () => state.color, current: () => state.brush, pick: (brush) => choose({ brush }) },
);

const fills = choiceGrid<FillId>(
  byId("fills"),
  keysOf(FILLS).map((id) => ({
    id,
    label: FILLS[id].label,
    draw(ctx) {
      const { width, height } = ctx.canvas;
      ctx.fillStyle = FILLS[id].style(ctx, state.color, { x: 0, y: 0, w: width, h: height });
      ctx.fillRect(0, 0, width, height);
    },
  })),
  { width: 144, height: 144, look: () => state.color, current: () => state.fill, pick: (fill) => choose({ fill }) },
);

const shapes = choiceGrid<ShapeId>(
  byId("shapes"),
  keysOf(SHAPES).map((id) => ({
    id,
    label: SHAPES[id].label,
    draw(ctx) {
      ctx.fillStyle = ctx.strokeStyle = state.color;
      ctx.lineWidth = 9;
      ctx.lineJoin = "round";
      ctx.beginPath();
      SHAPES[id].path(ctx, { x: 18, y: 18, w: 84, h: 84 });
      if (state.shapeFilled) ctx.fill();
      ctx.stroke();
    },
  })),
  {
    width: 120, height: 120, look: () => `${state.color} ${state.shapeFilled}`,
    current: () => state.shape, pick: (shape) => choose({ shape }),
  },
);

// ---------- Stickers ----------

const SHEET_LIST = [
  ...Object.entries(SHEETS).map(([id, { label, icon, stickers }]) => ({ id, label, icon, stickers: Object.keys(stickers) })),
  { id: "letters", label: "Letters", icon: "A", stickers: LETTERS },
];

let sheet = SHEET_LIST[0];
let stickers: ChoiceGrid | null = null;

const drawSticker = (ctx: CanvasRenderingContext2D, id: string): Promise<void> => showSticker(ctx, id, state.color);

function openSheet(id: string): void {
  sheet = SHEET_LIST.find((s) => s.id === id)!;
  const host = byId("stickers");
  const hasLetters = sheet.stickers === LETTERS;
  host.classList.toggle("letters", hasLetters);
  host.scrollTop = 0;
  stickers = choiceGrid(
    host,
    sheet.stickers.map((id) => ({ id, label: id, draw: (ctx) => drawSticker(ctx, id) })),
    {
      width: 144, height: 144, look: () => (hasLetters ? state.color : ""),
      current: () => state.sticker, pick: (sticker) => { choose({ sticker }); void chooseSticker(); },
    },
  );
}

const sheets = choiceGrid(
  byId("sheets"),
  SHEET_LIST.map(({ id, label, icon }) => ({ id, label, draw: (ctx) => drawSticker(ctx, icon) })),
  { width: 80, height: 80, current: () => sheet.id, pick: (id) => { openSheet(id); choose({}); } },
);

const moves = choiceGrid<MoveId>(
  byId("moves"),
  keysOf(MOVES).map((id) => ({ id, label: MOVES[id].label, draw: (ctx) => drawTrail(ctx, MOVES[id].trail) })),
  { width: 88, height: 72, showLabels: true, pick: moveSelected },
);

/** Dots that follow a move, growing stronger towards its end. */
function drawTrail(ctx: CanvasRenderingContext2D, trail: Move["trail"]): void {
  for (let t = 0; t <= 1; t += 1 / 9) {
    const [x, y, radius = 3 + t * 6] = trail(t);
    ctx.fillStyle = `rgb(255 91 74 / ${0.25 + t * 0.75})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- Scenes ----------

const scenes = choiceGrid<SceneId>(
  byId("scenes"),
  keysOf(SCENES).map((id) => ({
    id,
    label: SCENES[id].label,
    async draw(ctx) {
      // Let the screen breathe between scenes; each is a full painting.
      await new Promise((resolve) => setTimeout(resolve, 0));
      ctx.imageSmoothingQuality = "high";
      previewScene(ctx, id, THUMB_WIDTH, THUMB_HEIGHT);
    },
  })),
  { width: THUMB_WIDTH, height: THUMB_HEIGHT, showLabels: true, current: () => currentPage()?.scene ?? null, pick: setScene },
);

// ---------- Colors and sizes ----------

function buildColors(): void {
  const host = byId("colors");
  for (const { name, hex } of COLORS) {
    const button = document.createElement("button");
    button.className = "color";
    button.style.setProperty("--color", hex);
    button.title = name;
    button.setAttribute("aria-label", name);
    button.dataset.color = hex;
    button.onclick = () => chooseColor(hex);
    host.append(button);
  }
  const any = document.createElement("label");
  any.className = "color any";
  any.title = "Pick any color";
  const input = document.createElement("input");
  input.type = "color";
  input.value = "#3A8DFF";
  input.setAttribute("aria-label", "Pick any color");
  // Dragging in the picker sends a stream of colors: show one per screen refresh, and tap once at the end.
  let frame = 0;
  input.addEventListener("input", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => chooseColor(input.value.toUpperCase(), false));
  });
  input.addEventListener("change", () => play("tap"));
  any.append(input);
  host.append(any);
}

function chooseColor(color: string, sound = true): void {
  // The rainbow makes its own colors, so picking one means wanting a different brush.
  const brush: Brush = BRUSHES[state.brush];
  choose(state.tool === "draw" && brush.ownColor ? { color, brush: "crayon" } : { color }, sound);
}

function markColors(): void {
  const swatches = all(".color", byId("colors"));
  const chosen = swatches.find((s) => s.dataset.color === state.color) ?? swatches.at(-1);
  for (const s of swatches) s.classList.toggle("on", s === chosen);
}

// ---------- Keeping up to date ----------

export function initTray(): void {
  buildColors();
  openSheet(sheet.id);

  for (const b of all(".tool", byId("tools"))) b.onclick = () => chooseTool(b.dataset.tool as Tool);
  const sizes = all("button", byId("sizes"));
  for (const b of sizes) b.onclick = () => choose({ size: Number(b.dataset.size) as SizeIndex });
  const mirror = byId("mirrorBtn");
  mirror.onclick = () => choose({ mirror: !state.mirror });
  byId("wipeBtn").onclick = wipePage;
  const markShapeStyle = initSwitch(byId("shapeStyle"), () => state.shapeFilled, (shapeFilled) => choose({ shapeFilled }));
  const markSceneScope = initSwitch(byId("sceneScope"), () => state.sceneEverywhere, (sceneEverywhere) => choose({ sceneEverywhere }));

  const update = (): void => {
    const showing = [state.tool, state.tool === "sticker" && (sheet.stickers === LETTERS || isLetter(state.sticker)) ? "letters" : ""];
    for (const part of all("[data-for]", byId("tray"))) {
      part.hidden = !part.dataset.for!.split(" ").some((name) => showing.includes(name));
    }
    for (const b of all(".tool", byId("tools"))) mark(b, b.dataset.tool === state.tool);
    for (const b of sizes) mark(b, Number(b.dataset.size) === state.size);
    mark(mirror, state.mirror);
    markShapeStyle();
    markSceneScope();
    markColors();
    for (const grid of [brushes, fills, shapes, sheets, stickers, moves, scenes]) grid?.refresh();
  };
  on("tool", update);
  on("scene", scenes.mark);
  on("turn", () => { if (state.tool === "scene") scenes.mark(); });
}
