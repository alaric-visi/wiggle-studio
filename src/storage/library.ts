import { DEFAULT_FPS, SAVE_DELAY } from "../config.ts";
import { toPng } from "../dom.ts";
import { emit, on } from "../events.ts";
import { pictureMark } from "../marks/kinds.ts";
import { compressPages, makePage, newId } from "../movie/page.ts";
import { setMovie } from "../movie/pages.ts";
import { setFps } from "../movie/playback.ts";
import { sampleMovie } from "../movie/sample-movie.ts";
import { state } from "../state.ts";
import type { Page } from "../types.ts";
import { type Drawing, listMovies, loadDrawings, type SavedMovie, saveMovie } from "./db.ts";
import { loadLegacyMovie } from "./legacy.ts";

/** The movie being worked on, and which version of each page is safely stored. */
let movieId = newId();
let stored = new Map<string, number>();

let timer: number | undefined;
let unsaved = false;
let saving: Promise<void> = Promise.resolve();
let warned = false;

function scheduleSave(): void {
  unsaved = true;
  clearTimeout(timer);
  timer = window.setTimeout(saveNow, SAVE_DELAY);
}

/** Save anything not yet saved. Saves run one after another, never at the same time. */
export function saveNow(): Promise<void> {
  clearTimeout(timer);
  saving = saving.then(async () => {
    if (!unsaved) return;
    unsaved = false;
    try {
      await store();
    } catch {
      unsaved = true;
      // Say so once, so nobody closes the tab believing their movie is safe.
      if (!warned) emit("notice", "I can't keep this movie here. Press Save to keep it!");
      warned = true;
    }
  });
  return saving;
}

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

async function show(id: string, pages: Page[], fps = DEFAULT_FPS, isStored = false): Promise<void> {
  await saveNow();
  movieId = id;
  stored = new Map(isStored ? pages.map((page) => [page.id, page.blobVersion]) : []);
  const opened = setMovie(pages);
  setFps(fps);
  // Opening a movie announces changes, but there is nothing new to save yet.
  clearTimeout(timer);
  unsaved = false;
  await opened;
}

export async function openMovie(movie: SavedMovie): Promise<void> {
  const drawings = await loadDrawings(movie.pages.map((page) => page.id));
  const pages = movie.pages.map(({ id, scene }, i) => {
    const drawing = drawings[i];
    if (drawing instanceof Blob) return makePage(scene, drawing, [pictureMark(drawing)], id);
    return makePage(scene, drawing?.picture, drawing?.marks, id);
  });
  await show(movie.id, pages, movie.fps, true);
}

export function newMovie(): Promise<void> {
  return show(newId(), [makePage()]);
}

export function isCurrentMovie(movie: SavedMovie): boolean {
  return movie.id === movieId;
}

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
    scheduleSave();
    return false;
  }
  await show(newId(), await sampleMovie());
  return true;
}

export function initAutosave(): void {
  on("ink", scheduleSave);
  on("scene", scheduleSave);
  on("pages", scheduleSave);
  on("speed", scheduleSave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void saveNow();
  });
}
