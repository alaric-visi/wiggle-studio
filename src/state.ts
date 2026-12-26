import { COLORS, DEFAULT_FPS } from "./config.ts";
import type { BrushId, FillId, Page, ShapeId, SizeIndex, Tool } from "./types.ts";

interface State {
  pages: Page[];
  /** Index of the page on the paper. */
  current: number;
  /** True while a change that spans pages is under way, so drawing must wait. */
  locked: boolean;

  tool: Tool;
  brush: BrushId;
  fill: FillId;
  shape: ShapeId;
  shapeFilled: boolean;
  sticker: string;
  color: string;
  size: SizeIndex;
  /** Draw a reflection on the other half of the paper. */
  mirror: boolean;
  /** Whether picking a scene changes every page or just this one. */
  sceneEverywhere: boolean;

  /** Show the previous pages faintly behind this one ("Ghost"). */
  ghost: boolean;
  fps: number;
  playing: boolean;
  soundOn: boolean;
}

export const state: State = {
  pages: [],
  current: 0,
  locked: false,

  tool: "draw",
  brush: "crayon",
  fill: "plain",
  shape: "circle",
  shapeFilled: true,
  sticker: "dog",
  color: COLORS[0].hex,
  size: 1,
  mirror: false,
  sceneEverywhere: true,

  ghost: true,
  fps: DEFAULT_FPS,
  playing: false,
  soundOn: true,
};

export function currentPage(): Page {
  return state.pages[state.current];
}
