import { DEFAULT_FPS } from "../config.ts";
import { toPng } from "../dom.ts";
import { on } from "../events.ts";
import { pictureMark } from "../marks/kinds.ts";
import { compressPages, makePage, newId } from "../movie/page.ts";
import { setMovie } from "../movie/pages.ts";
import { setFps } from "../movie/playback.ts";
import { sampleMovie } from "../movie/sample-movie.ts";
import { state } from "../state.ts";
import type { Page } from "../types.ts";
import { autosaver } from "./autosave.ts";
import { deleteMovie, type Drawing, listMovies, loadDrawings, type SavedMovie, saveMovie } from "./db.ts";
import { loadLegacyMovie } from "./legacy.ts";
import type { Shelf } from "./shelf.ts";

/** The movie being worked on, and which version of each page is safely stored. */
let movieId = newId();
let stored = new Map<string, number>();

async function store(): Promise<void> {
  await compressPages();
  const pages = [...state.pages];
  const changed = new Map<string, Drawing>();
  const versions = new Map<string, number>();
  for (const page of pages) {
    versions.set(page.id, page.blobVersion);
    if (page.blob && stored.get(page.id) !== page.blobVersion) changed.set(page.id, { picture: page.blob, marks: page.blobMarks });
  }
  const unused = [...stored.keys()].filter((id) => !versions.has(id));
  const cover = await toPng(pages[0].thumb).catch(() => null);
  await saveMovie(
    {
      id: movieId,
      fps: state.fps,
      pages: pages.map(({ id, scene }) => ({ id, scene })),
      cover,
      updated: Date.now(),
    },
    changed,
    unused,
  );
  stored = versions;
}

const autosave = autosaver(store);
/** Save anything not yet saved. */
export const saveNow = autosave.now;

async function show(id: string, pages: Page[], fps = DEFAULT_FPS, isStored = false): Promise<void> {
  await saveNow();
  movieId = id;
  stored = new Map(isStored ? pages.map((page) => [page.id, page.blobVersion]) : []);
  const opened = setMovie(pages);
  setFps(fps);
  // Opening a movie announces changes, but there is nothing new to save yet.
  autosave.forget();
  await opened;
}

async function openMovie(movie: SavedMovie): Promise<void> {
  const drawings = await loadDrawings(movie.pages.map((page) => page.id));
  const pages = movie.pages.map(({ id, scene }, i) => {
    const drawing = drawings[i];
    if (drawing instanceof Blob) return makePage(scene, drawing, [pictureMark(drawing)], id);
    return makePage(scene, drawing?.picture, drawing?.marks, id);
  });
  await show(movie.id, pages, movie.fps, true);
}

function newMovie(): Promise<void> {
  return show(newId(), [makePage()]);
}

export const shelf: Shelf = {
  async list() {
    return (await listMovies()).map((movie) => ({
      pageCount: movie.pages.length,
      cover: movie.cover,
      current: movie.id === movieId,
      open: () => openMovie(movie),
      bin: () => deleteMovie(movie),
    }));
  },
  fresh: [{ label: "New movie", start: newMovie }],
};

/** Open the last movie, or version 1's, or the sample. True if this is a first visit. */
export async function openLastMovie(): Promise<boolean> {
  const [latest] = await listMovies().catch(() => []);
  if (latest) {
    await openMovie(latest);
    return false;
  }
  const legacy = await loadLegacyMovie();
  if (legacy) {
    await show(newId(), legacy.pages, legacy.fps);
    autosave.schedule();
    return false;
  }
  await show(newId(), await sampleMovie());
  return true;
}

export function initAutosave(): void {
  on("ink", autosave.schedule);
  on("scene", autosave.schedule);
  on("pages", autosave.schedule);
  on("speed", autosave.schedule);
}
