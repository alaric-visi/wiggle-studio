import { COLORS, DEFAULT_FPS, STAMPS } from "./config";
import type { Frame, SizeIndex, Tool } from "./types";

interface State {
  frames: Frame[];
  /** Index of the page on the paper. */
  current: number;
  tool: Tool;
  color: string;
  size: SizeIndex;
  stamp: string;
  /** Show the previous page faintly behind this one ("Ghost"). */
  onion: boolean;
  fps: number;
  playing: boolean;
  soundOn: boolean;
}

export const state: State = {
  frames: [],
  current: 0,
  tool: "pen",
  color: COLORS[1],
  size: 1,
  stamp: STAMPS[0],
  onion: true,
  fps: DEFAULT_FPS,
  playing: false,
  soundOn: true,
};

export function currentFrame(): Frame {
  return state.frames[state.current];
}
