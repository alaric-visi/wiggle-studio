/** The paper, in pixels. Everything drawn uses these coordinates. */
export const WIDTH = 1600;
export const HEIGHT = 1000;

export const FULL_PAGE = { x: 0, y: 0, w: WIDTH, h: HEIGHT } as const;

export const THUMB_WIDTH = 208;
export const THUMB_HEIGHT = 130;

export const GIF_WIDTH = 800;
export const GIF_HEIGHT = 500;

// ---------- Memory limits, sized for an 8 GB computer (see docs/PLAN.md) ----------

/** Pages kept uncompressed, at 6.4 MB each. The rest are compressed. */
export const MAX_OPEN_PAGES = 12;
/** Shared by undo and redo across the whole movie. */
export const UNDO_BUDGET = 64 * 1024 * 1024;
export const MAX_PAGES = 120;

export const DEFAULT_FPS = 6;
/** How strongly the previous page, and the one before it, show through in Ghost mode. */
export const GHOST_ALPHAS = [0.26, 0.12] as const;

export const SAVE_DELAY = 800;
/** Where version 1 kept its movie. */
export const LEGACY_STORAGE_KEY = "wiggle-studio";

export const COLORS = [
  { name: "Red", hex: "#FF5B4A" }, { name: "Orange", hex: "#FF9F1C" }, { name: "Yellow", hex: "#FFC93C" }, { name: "Lemon", hex: "#FFF07A" }, { name: "Lime", hex: "#9BDB3F" },
  { name: "Green", hex: "#2FB86E" }, { name: "Forest", hex: "#1B7A4B" }, { name: "Teal", hex: "#17B8B0" }, { name: "Sky", hex: "#7FD0FF" }, { name: "Blue", hex: "#3A8DFF" },
  { name: "Navy", hex: "#1D2B5A" }, { name: "Purple", hex: "#8B4DFF" }, { name: "Lilac", hex: "#CDA5FF" }, { name: "Hot pink", hex: "#FF3F9A" }, { name: "Pink", hex: "#FFA9CF" },
  { name: "Peach", hex: "#FFDDC2" }, { name: "Sand", hex: "#E8B48A" }, { name: "Caramel", hex: "#B97A4B" }, { name: "Chocolate", hex: "#7A4A2A" }, { name: "Cocoa", hex: "#4A2B1A" },
  { name: "White", hex: "#FFFFFF" }, { name: "Silver", hex: "#B9C2D0" }, { name: "Gray", hex: "#6C7689" }, { name: "Black", hex: "#17171F" },
] as const;
