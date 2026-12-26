import { DEFAULT_FPS } from "../config.ts";
import { makeCanvas, toPng } from "../dom.ts";
import { newId } from "../movie/page.ts";
import { autosaver } from "../storage/autosave.ts";
import { answer, database } from "../storage/database.ts";
import type { Shelf } from "../storage/shelf.ts";
import { COVER_SIZE, EMPTY, GRIDS, OLD_STORAGE_KEY } from "./config.ts";
import { openMovie } from "./movie.ts";
import { drawPatch, flatten, makePage } from "./page.ts";
import { type PaintedCell, pieceFrom } from "./piece.ts";
import { setFps } from "./playback.ts";
import { sampleMovie } from "./sample-movie.ts";
import { isScene } from "./scenes.ts";
import { on, pixel } from "./state.ts";
import type { GridSize, PixelPage } from "./types.ts";

interface SavedMovie {
  id: string;
  grid: GridSize;
  fps: number;
  pages: readonly PixelPage[];
  cover: Blob | null;
  updated: number;
}

const MOVIES = "movies";

/** Kept apart from Wiggle Studio's movies, so that neither can harm the other. */
const open = database("wiggle-studio-pixel", (db) => db.createObjectStore(MOVIES, { keyPath: "id" }));

async function movies(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await open()).transaction(MOVIES, mode).objectStore(MOVIES);
}

async function listMovies(): Promise<SavedMovie[]> {
  const saved: SavedMovie[] = await answer((await movies("readonly")).getAll());
  return saved.sort((a, b) => b.updated - a.updated);
}

// ---------- The movie being worked on ----------

let movieId = newId();
/** The pages and speed that are safely stored. */
let stored: { pages: readonly PixelPage[]; fps: number } | null = null;

async function store(): Promise<void> {
  const { grid, pages } = pixel.movie;
  const { fps } = pixel;
  const cover = makeCanvas(COVER_SIZE.width, COVER_SIZE.height);
  drawPatch(cover, flatten(pages[0], grid));
  const movie: SavedMovie = { id: movieId, grid, fps, pages, cover: await toPng(cover.canvas).catch(() => null), updated: Date.now() };
  await answer((await movies("readwrite")).put(movie));
  stored = { pages, fps };
}

const autosave = autosaver(store);
/** Save anything not yet saved. */
export const saveNow = autosave.now;

async function show(id: string, grid: GridSize, pages: readonly PixelPage[], fps: number): Promise<void> {
  await saveNow();
  movieId = id;
  // There is nothing new to save until something changes.
  stored = { pages, fps };
  openMovie(grid, pages);
  setFps(fps);
  autosave.forget();
}

export const shelf: Shelf = {
  async list() {
    return (await listMovies()).map((movie) => ({
      pageCount: movie.pages.length,
      cover: movie.cover,
      current: movie.id === movieId,
      open: () => show(movie.id, movie.grid, movie.pages, movie.fps),
      bin: async () => { await answer((await movies("readwrite")).delete(movie.id)); },
    }));
  },
  fresh: (Object.keys(GRIDS) as GridSize[]).map((grid) => ({
    label: GRIDS[grid].label,
    start: () => show(newId(), grid, [makePage()], DEFAULT_FPS),
  })),
};

/** The first version of Pixel Studio kept one movie, as runs of squares: how many in a row, then their color. */
interface OldMovie {
  grid: GridSize;
  fps: number;
  pages: { scene: unknown; runs: number[] }[];
}

/** The movie it left behind, with each page's drawing as one piece. The original is left in place. */
function loadOldMovie(): { grid: GridSize; fps: number; pages: PixelPage[] } | null {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_STORAGE_KEY) ?? "null") as OldMovie | null;
    if (!old?.pages.length || !Object.hasOwn(GRIDS, old.grid)) return null;
    const { width } = GRIDS[old.grid];
    const pages = old.pages.map(({ scene, runs }) => {
      const cells: PaintedCell[] = [];
      let at = 0;
      for (let i = 0; i < runs.length; i += 2) {
        for (let n = 0; n < runs[i]; n++, at++) {
          if (runs[i + 1] !== EMPTY) cells.push({ x: at % width, y: Math.floor(at / width), color: runs[i + 1] });
        }
      }
      const drawing = pieceFrom("picture", cells);
      return makePage(isScene(scene) ? scene : null, drawing ? [{ ...drawing, color: null }] : []);
    });
    return { grid: old.grid, fps: old.fps, pages };
  } catch {
    return null;
  }
}

/** Open the last movie, or the old version's, or the sample. True if this is a first visit. */
export async function openLastMovie(): Promise<boolean> {
  const [latest] = await listMovies().catch(() => []);
  const movie = latest ?? loadOldMovie();
  if (movie) await show(latest?.id ?? newId(), movie.grid, movie.pages, movie.fps);
  else await show(newId(), "medium", sampleMovie(), DEFAULT_FPS);
  if (movie && !latest) autosave.schedule();
  return !movie;
}

export function initAutosave(): void {
  const saveIfChanged = (): void => {
    if (pixel.movie.pages !== stored?.pages || pixel.fps !== stored.fps) autosave.schedule();
  };
  on("movie", saveIfChanged);
  on("speed", saveIfChanged);
}
