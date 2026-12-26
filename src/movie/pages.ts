import { FULL_PAGE, GHOST_ALPHAS, MAX_PAGES } from "../config.ts";
import { clearCanvas } from "../dom.ts";
import { emit } from "../events.ts";
import { play } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import type { Page, SceneId } from "../types.ts";
import { editInk, history, record, whileLocked } from "./edit.ts";
import type { Change } from "./history.ts";
import { closeAllBut, copyPage, drawThumb, makePage, openPage, refreshThumbs } from "./page.ts";
import { ready, stop } from "./playback.ts";

/** Load the current page, and the ones ghosted behind it. */
async function openCurrent(): Promise<void> {
  const { pages, current } = state;
  const wanted = pages.slice(Math.max(0, current - GHOST_ALPHAS.length), current + 1).filter((p) => !p.canvas);
  if (!wanted.length) return;
  try {
    await Promise.all(wanted.map(openPage));
    emit("turn");
  } catch {
    emit("notice", "Oh no, this page won't open.");
  }
}

export async function turnTo(index: number): Promise<void> {
  emit("settle");
  state.current = Math.max(0, Math.min(state.pages.length - 1, index));
  emit("turn");
  await openCurrent();
}

export async function selectPage(index: number): Promise<void> {
  if (!ready()) return;
  play("page");
  await turnTo(index);
}

/** Open a movie in place of the current one. */
export async function setMovie(pages: Page[]): Promise<void> {
  stop();
  history.clear();
  closeAllBut(pages);
  state.pages = pages;
  state.current = 0;
  emit("pages");
  emit("history");
  await openCurrent();
  if (state.pages === pages) refreshThumbs(pages); // unless another movie was opened meanwhile
}

/** Swap in a new list of pages. Pages that drop out are kept by the change, so they can come back. */
export function rearrange(pages: Page[], current: number): Change {
  let other = { pages, current };
  const swap = (): Promise<void> => {
    const now = { pages: state.pages, current: state.current };
    state.pages = other.pages;
    state.current = other.current;
    other = now;
    emit("pages");
    return openCurrent();
  };
  void swap();
  return { bytes: 0, flip: swap };
}

/** Whether there is room for more pages. Says so if there isn't. */
export function hasRoom(count = 1): boolean {
  if (state.pages.length + count <= MAX_PAGES) return true;
  emit("notice", "Wow, this movie is full! Start a new one?");
  return false;
}

/** The movie with extra pages put in at an index. */
export function withPages(index: number, pages: Page[]): Page[] {
  return [...state.pages.slice(0, index), ...pages, ...state.pages.slice(index)];
}

function insertBlank(index: number): void {
  if (!ready() || !hasRoom()) return;
  const page = makePage(currentPage().scene);
  drawThumb(page);
  record(rearrange(withPages(index, [page]), index));
  play("addPage");
}

export function addPage(): void {
  insertBlank(state.current + 1);
}

export function addPageAtEnd(): void {
  insertBlank(state.pages.length);
}

export function duplicatePage(): Promise<void> {
  return whileLocked(async () => {
    if (!hasRoom()) return;
    const index = state.current + 1;
    record(rearrange(withPages(index, [await copyPage(currentPage())]), index));
    play("copyPage");
  });
}

export function deletePage(): void {
  if (!ready() || state.pages.length < 2) return;
  const pages = state.pages.filter((_, i) => i !== state.current);
  record(rearrange(pages, Math.min(state.current, pages.length - 1)));
  play("bin");
}

export function wipePage(): void {
  if (!ready()) return;
  const page = currentPage();
  if (!page.canvas) return;
  record(editInk(page, [], FULL_PAGE, clearCanvas));
  play("wipe");
}

/** Change the background of this page, or of every page. */
export function setScene(scene: SceneId): void {
  if (!ready()) return;
  const pages = state.sceneEverywhere ? [...state.pages] : [currentPage()];
  let other: SceneId[] = pages.map(() => scene);
  const swap = (): void => {
    const now = pages.map((p) => p.scene);
    pages.forEach((p, i) => { p.scene = other[i]; });
    other = now;
    emit("scene");
    refreshThumbs(pages);
  };
  swap();
  record({ bytes: 0, flip: swap });
  play("sticker");
}
