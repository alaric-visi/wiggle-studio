import { MAX_PAGES } from "../config.ts";
import { emit as announce } from "../events.ts";
import { History } from "../movie/history.ts";
import { play } from "../sound.ts";
import { MAX_UNDO } from "./config.ts";
import { flatten, makePage } from "./page.ts";
import { ready } from "./playback.ts";
import type { PixelSceneId } from "./scenes.ts";
import { currentPage, emit, pixel } from "./state.ts";
import type { GridSize, PixelMovie, PixelPage } from "./types.ts";

/** Every change counts as one, however big. */
export const history = new History(MAX_UNDO);

function show(movie: PixelMovie): void {
  pixel.movie = movie;
  pixel.draft = null;
  emit("movie");
}

/** Open a movie, which can't be undone. */
export function openMovie(grid: GridSize, pages: readonly PixelPage[]): void {
  history.clear();
  show({ grid, pages, current: 0 });
  emit("history");
}

/** Change the movie. The whole movie before it is kept for undo, sharing whatever stayed the same. */
export function change(next: Partial<PixelMovie>): void {
  let [showing, other] = [{ ...pixel.movie, ...next }, pixel.movie];
  history.push({
    bytes: 1,
    flip() {
      [showing, other] = [other, showing];
      show(showing);
    },
  });
  show(showing);
  emit("history");
}

/** Replace the page on the paper. */
export function changePage(next: Partial<PixelPage>): void {
  const { pages, current } = pixel.movie;
  change({ pages: pages.map((page, i) => (i === current ? { ...page, ...next } : page)) });
}

export async function undo(): Promise<void> {
  ready();
  if (!(await history.undo())) return;
  emit("history");
  play("undo");
}

export async function redo(): Promise<void> {
  ready();
  if (!(await history.redo())) return;
  emit("history");
  play("redo");
}

// ---------- Pages ----------

/** Turn to a page. The first and last pages are as far as it goes. */
export function turnTo(index: number): void {
  show({ ...pixel.movie, current: Math.max(0, Math.min(pixel.movie.pages.length - 1, index)) });
}

export function selectPage(index: number): void {
  ready();
  turnTo(index);
  play("page");
}

function insertPage(index: number, page: PixelPage): boolean {
  const { pages } = pixel.movie;
  if (pages.length >= MAX_PAGES) {
    announce("notice", "Wow, this movie is full! Start a new one?");
    return false;
  }
  change({ pages: [...pages.slice(0, index), page, ...pages.slice(index)], current: index });
  return true;
}

/** New pages keep the scene of the page before, so a movie stays in one place. */
export function addPage(): void {
  ready();
  if (insertPage(pixel.movie.current + 1, makePage(currentPage().scene))) play("addPage");
}

export function addPageAtEnd(): void {
  ready();
  const { pages } = pixel.movie;
  if (insertPage(pages.length, makePage(pages.at(-1)!.scene))) play("addPage");
}

export function duplicatePage(): void {
  ready();
  if (insertPage(pixel.movie.current + 1, { ...currentPage() })) play("copyPage");
}

export function deletePage(): void {
  ready();
  const { pages, current } = pixel.movie;
  if (pages.length < 2) return;
  change({ pages: pages.filter((_, i) => i !== current), current: Math.min(current, pages.length - 2) });
  play("bin");
}

/** Wipes the drawing but leaves the scene. */
export function wipePage(): void {
  ready();
  if (!currentPage().pieces.length) return;
  changePage({ pieces: [] });
  play("wipe");
}

export function setScene(scene: PixelSceneId | null): void {
  ready();
  if (pixel.sceneEverywhere) change({ pages: pixel.movie.pages.map((page) => ({ ...page, scene })) });
  else changePage({ scene });
  play("tap");
}

/** Turn the scene into ordinary squares, under the drawing, that can be drawn on and rubbed out. */
export function squaresFromScene(): void {
  ready();
  const { scene, pieces } = currentPage();
  if (!scene) {
    announce("notice", "Pick a scene first!");
    return;
  }
  const patch = flatten(makePage(scene), pixel.movie.grid);
  changePage({ scene: null, pieces: [{ ...patch, kind: "picture", x: 0, y: 0, scale: 1, color: null }, ...pieces] });
  play("magic");
}
