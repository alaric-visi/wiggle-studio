export const WIDTH = 800;
export const HEIGHT = 500;

/** Border width of #paper in main.css, needed to map the pointer to pixels. */
export const PAPER_BORDER = 4;

export const THUMB_WIDTH = 160;
export const THUMB_HEIGHT = 100;

export const GIF_WIDTH = 640;
export const GIF_HEIGHT = 400;

export const MAX_UNDO = 20;
export const DEFAULT_FPS = 6;
export const ONION_ALPHA = 0.22;

export const STORAGE_KEY = "wiggle-studio";

/** Small, medium and big for each kind of brush, in paper pixels. */
export const SIZES = {
  line: [4, 10, 24],
  spray: [14, 26, 46],
  eraser: [12, 28, 56],
  stamp: [44, 76, 120],
} as const;

export const COLORS = [
  "#1D2B5A", "#FF5B4A", "#FF9F1C", "#FFC93C", "#2FB86E",
  "#3A8DFF", "#A259FF", "#FF7EB6", "#8B5A2B", "#FFFFFF",
] as const;

export const STAMPS = ["⭐", "❤️", "🐶", "🐱", "🦖", "🚀", "🌸", "🌈", "☀️", "🍕"] as const;
