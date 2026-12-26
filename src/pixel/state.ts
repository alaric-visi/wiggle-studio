import { COLORS, DEFAULT_FPS } from "../config.ts";
import { announcer } from "../events.ts";
import type { SizeIndex } from "../types.ts";
import { toNumber } from "./color.ts";
import { makePage } from "./page.ts";
import { STICKERS } from "./stickers.ts";
import type { PixelMovie, PixelPage, PixelTool } from "./types.ts";

interface PixelState {
  movie: PixelMovie;
  /** Shown in place of the current page while something is being drawn or dragged. */
  draft: PixelPage | null;

  tool: PixelTool;
  brush: "pencil" | "rainbow";
  shape: "line" | "box";
  sticker: string;
  /** 0xRRGGBB */
  color: number;
  size: SizeIndex;
  /** The next tap on the paper picks its color up. */
  picking: boolean;
  /** Whether picking a scene changes every page or just this one. */
  sceneEverywhere: boolean;

  ghost: boolean;
  showGrid: boolean;
  fps: number;
  playing: boolean;
}

export const pixel: PixelState = {
  movie: { grid: "medium", pages: [makePage()], current: 0 },
  draft: null,

  tool: "draw",
  brush: "pencil",
  shape: "line",
  sticker: STICKERS[0].name,
  color: toNumber(COLORS[0].hex),
  size: 0,
  picking: false,
  sceneEverywhere: true,

  ghost: true,
  showGrid: true,
  fps: DEFAULT_FPS,
  playing: false,
};

export const currentPage = (): PixelPage => pixel.movie.pages[pixel.movie.current];

/** What Pixel Studio announces to its own interface. */
interface PixelEvents {
  /** The movie changed, or a different page is showing. */
  movie: undefined;
  /** What undo and redo can do has changed. */
  history: undefined;
  /** What is on the paper looks different. */
  view: undefined;
  playing: undefined;
  speed: undefined;
  /** The tool or one of its options changed. */
  tool: undefined;
  /** Finish anything half done, and put down what is picked up. */
  settle: undefined;
}

export const { on, emit } = announcer<PixelEvents>();
