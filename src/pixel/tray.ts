import { all, byId, mark } from "../dom.ts";
import { play } from "../sound.ts";
import type { SizeIndex } from "../types.ts";
import { choiceGrid, initSwitch } from "../ui/choices.ts";
import { colorPalette } from "../ui/colors.ts";
import { rainbow, toHex, toNumber } from "./color.ts";
import { GRIDS } from "./config.ts";
import { setScene, squaresFromScene, wipePage } from "./movie.ts";
import { drawPatch } from "./page.ts";
import { boxCells, cellsBetween } from "./painting.ts";
import { pieceFrom } from "./piece.ts";
import { type PixelSceneId, scenePixels, SCENES } from "./scenes.ts";
import { chooseSticker, recolorSelected, resizeSelected } from "./selection.ts";
import { currentPage, emit, on, pixel } from "./state.ts";
import { STICKERS } from "./stickers.ts";
import type { Cell, PixelTool } from "./types.ts";
import { paper } from "./view.ts";

// The tray works like Wiggle Studio's: each part of it lists the tools it is for in data-for.

/** Change a setting, then let the interface catch up. */
function choose(change: Partial<typeof pixel>): void {
  Object.assign(pixel, change);
  play("tap");
  emit("tool");
}

/** Draw a few squares as the picture on a button. */
function drawCells(ctx: CanvasRenderingContext2D, cells: Cell[], colorOf: (i: number) => number): void {
  drawPatch(ctx, pieceFrom("line", [
    ...[{ x: -1, y: -1 }, { x: 8, y: 6 }].map((corner) => ({ ...corner, color: -1 })), // room around the edge
    ...cells.map((cell, i) => ({ ...cell, color: colorOf(i) })),
  ])!);
}

const ZIGZAG = [...cellsBetween({ x: 0, y: 5 }, { x: 2, y: 1 }), ...cellsBetween({ x: 3, y: 2 }, { x: 5, y: 4 }), ...cellsBetween({ x: 6, y: 3 }, { x: 7, y: 0 })];
const PICTURE = { width: 144, height: 112, showLabels: true, look: () => toHex(pixel.color) };

const brushes = choiceGrid<typeof pixel.brush>(byId("pxBrushes"), [
  { id: "pencil", label: "Pencil", draw: (ctx) => drawCells(ctx, ZIGZAG, () => pixel.color) },
  { id: "rainbow", label: "Rainbow", draw: (ctx) => drawCells(ctx, ZIGZAG, (i) => rainbow(i * 28)) },
], { ...PICTURE, current: () => pixel.brush, pick: (brush) => choose({ brush, picking: false }) });

const shapes = choiceGrid<typeof pixel.shape>(byId("pxShapes"), [
  { id: "line", label: "Line", draw: (ctx) => drawCells(ctx, cellsBetween({ x: 0, y: 5 }, { x: 7, y: 0 }), () => pixel.color) },
  { id: "box", label: "Box", draw: (ctx) => drawCells(ctx, boxCells({ x: 1, y: 0 }, { x: 6, y: 5 }), () => pixel.color) },
], { ...PICTURE, current: () => pixel.shape, pick: (shape) => choose({ shape }) });

const stickers = choiceGrid(
  byId("pxStickers"),
  STICKERS.map((sticker) => ({ id: sticker.name, label: sticker.name, draw: (ctx) => drawPatch(ctx, sticker) })),
  { width: 150, height: 150, current: () => pixel.sticker, pick(sticker) { choose({ sticker }); chooseSticker(); } },
);

type SceneChoice = PixelSceneId | "none";

const scenes = choiceGrid<SceneChoice>(byId("pxScenes"), [
  { id: "none", label: "None", draw() {} },
  ...SCENES.map(({ id, name }) => ({
    id,
    label: name,
    draw(ctx: CanvasRenderingContext2D) {
      const { width, height } = GRIDS.medium;
      drawPatch(ctx, { width, height, pixels: scenePixels(id, width, height) });
    },
  })),
], { width: 192, height: 120, showLabels: true, current: () => currentPage().scene ?? "none", pick: (id) => setScene(id === "none" ? null : id) });

function chooseColor(hex: string, settled: boolean): void {
  pixel.color = toNumber(hex);
  pixel.picking = false;
  // The rainbow makes its own colors, so picking one means wanting the pencil.
  if (pixel.tool === "draw") pixel.brush = "pencil";
  if (settled) recolorSelected();
  emit("tool");
}

export function initTray(): void {
  const tray = byId("pxTray");
  const tools = all(".tool", byId("pxTools"));
  for (const b of tools) {
    b.onclick = () => {
      emit("settle");
      choose({ tool: b.dataset.tool as PixelTool, picking: false });
    };
  }
  const sizes = all("button", byId("pxSizes"));
  for (const b of sizes) {
    b.onclick = () => {
      choose({ size: Number(b.dataset.size) as SizeIndex });
      resizeSelected();
    };
  }
  const markColors = colorPalette(byId("pxColors"), { get: () => toHex(pixel.color), set: chooseColor });
  const pickButton = byId("pxPickBtn");
  pickButton.onclick = () => choose({ picking: !pixel.picking });
  const markScope = initSwitch(byId("pxSceneScope"), () => pixel.sceneEverywhere, (sceneEverywhere) => choose({ sceneEverywhere }));
  byId("pxSquaresBtn").onclick = squaresFromScene;
  byId("pxWipeBtn").onclick = wipePage;

  on("tool", () => {
    paper.dataset.tool = pixel.picking ? "pick" : pixel.tool;
    for (const part of all("[data-for]", tray)) part.hidden = !part.dataset.for!.split(" ").includes(pixel.tool);
    for (const b of tools) mark(b, b.dataset.tool === pixel.tool);
    for (const b of sizes) mark(b, Number(b.dataset.size) === pixel.size);
    mark(pickButton, pixel.picking);
    markScope();
    markColors();
    for (const grid of [brushes, shapes, stickers, scenes]) grid.refresh();
  });
  on("movie", scenes.mark);
}
