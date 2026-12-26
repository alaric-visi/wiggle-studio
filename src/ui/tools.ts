import { COLORS, STAMPS } from "../config";
import { all, byId } from "../dom";
import { blip } from "../sound";
import { state } from "../state";
import type { SizeIndex, Tool } from "../types";
import { paper } from "./paper";

const colors = byId("colors");
const stamps = byId("stamps");

const CURSORS: Partial<Record<Tool, string>> = { fill: "cell", stamp: "copy" };

function setTool(tool: Tool): void {
  state.tool = tool;
  all(".tool").forEach((b) => b.classList.toggle("on", b.dataset.tool === tool));
  // Stickers take the place of the crayons.
  stamps.hidden = tool !== "stamp";
  all(".swatch", colors).forEach((s) => { s.hidden = tool === "stamp"; });
  paper.style.cursor = CURSORS[tool] ?? "crosshair";
}

function pickColor(color: string, swatch: HTMLElement): void {
  state.color = color;
  all(".swatch", colors).forEach((s) => s.classList.toggle("on", s === swatch));
  // These tools ignore the colour, so go back to one that uses it.
  if (state.tool === "eraser" || state.tool === "rainbow" || state.tool === "stamp") setTool("pen");
  blip(600 + Math.random() * 200, 0.05);
}

function buildSwatches(): void {
  for (const color of COLORS) {
    const button = document.createElement("button");
    button.className = "swatch";
    button.classList.toggle("on", color === state.color);
    button.style.background = color;
    button.title = "Color";
    button.dataset.color = color;
    button.onclick = () => pickColor(color, button);
    stamps.before(button);
  }

  const any = document.createElement("label");
  any.className = "swatch rainbow";
  any.title = "Pick any color";
  const input = document.createElement("input");
  input.type = "color";
  input.id = "anyColor";
  input.value = "#3A8DFF";
  input.setAttribute("aria-label", "Pick any color");
  input.addEventListener("input", () => pickColor(input.value, any));
  any.append(input);
  stamps.before(any);
}

function buildStamps(): void {
  for (const stamp of STAMPS) {
    const button = document.createElement("button");
    button.className = "stamp";
    button.classList.toggle("on", stamp === state.stamp);
    button.textContent = stamp;
    button.onclick = () => {
      state.stamp = stamp;
      all(".stamp", stamps).forEach((s) => s.classList.toggle("on", s === button));
      blip(800, 0.05);
    };
    stamps.append(button);
  }
}

export function initTools(): void {
  buildSwatches();
  buildStamps();
  all(".tool").forEach((b) => {
    b.onclick = () => {
      setTool(b.dataset.tool as Tool);
      blip(500, 0.05);
    };
  });
  all(".size").forEach((b) => {
    b.onclick = () => {
      state.size = Number(b.dataset.size) as SizeIndex;
      all(".size").forEach((s) => s.classList.toggle("on", s === b));
      blip(400 + state.size * 150, 0.05);
    };
  });
}
