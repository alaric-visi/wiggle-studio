import { byId, mark } from "../dom.ts";
import { play } from "../sound.ts";
import { initKeys } from "../ui/keys.ts";
import { openShelf } from "../ui/movies-dialog.ts";
import { openSaveDialog } from "../ui/save-dialog.ts";
import { speedButtons } from "../ui/speeds.ts";
import { FULL_SIZE, GIF_SIZE } from "./config.ts";
import { addPage, deletePage, duplicatePage, history, redo, selectPage, undo } from "./movie.ts";
import { drawPatch, flatten } from "./page.ts";
import { ready, setFps, togglePlay } from "./playback.ts";
import { onSelectionKey } from "./selection.ts";
import { emit, on, pixel } from "./state.ts";
import { saveNow, shelf } from "./storage.ts";
import { zoomMiddle } from "./view.ts";

const ZOOM_STEP = 1.5;

function toggleButton(id: string, setting: "ghost" | "showGrid"): void {
  const button = byId(id);
  button.onclick = () => {
    pixel[setting] = !pixel[setting];
    mark(button, pixel[setting]);
    emit("view");
    play("tap");
  };
}

function save(): void {
  ready();
  const { pages, grid, current } = pixel.movie;
  openSaveDialog({
    name: "pixel",
    currentPage: current,
    film: {
      pageCount: pages.length,
      fps: pixel.fps,
      gifSize: GIF_SIZE,
      fullSize: FULL_SIZE,
      paint: (ctx, i) => drawPatch(ctx, flatten(pages[i], grid)),
    },
  });
}

/** The top bar, the page buttons and the keyboard. */
export function initControls(): void {
  const studio = byId("pixelApp");
  const playLabel = byId("pxPlayLbl");
  const playButton = byId("pxPlayBtn");
  playButton.onclick = togglePlay;
  on("playing", () => {
    playButton.classList.toggle("stop", pixel.playing);
    studio.classList.toggle("playing", pixel.playing);
    playLabel.textContent = pixel.playing ? "Stop" : "Play";
  });
  on("speed", speedButtons(byId("pxSpeeds"), () => pixel.fps, setFps));
  toggleButton("pxGhostBtn", "ghost");
  toggleButton("pxGridBtn", "showGrid");
  byId("pxZoomIn").onclick = () => zoomMiddle(ZOOM_STEP);
  byId("pxZoomOut").onclick = () => zoomMiddle(1 / ZOOM_STEP);

  const undoButton = byId<HTMLButtonElement>("pxUndoBtn");
  const redoButton = byId<HTMLButtonElement>("pxRedoBtn");
  const deleteButton = byId<HTMLButtonElement>("pxDelBtn");
  undoButton.onclick = () => void undo();
  redoButton.onclick = () => void redo();
  deleteButton.onclick = deletePage;
  byId("pxAddBtn").onclick = addPage;
  byId("pxDupBtn").onclick = duplicatePage;
  on("history", () => {
    undoButton.disabled = !history.canUndo;
    redoButton.disabled = !history.canRedo;
  });
  on("movie", () => { deleteButton.disabled = pixel.movie.pages.length < 2; });

  byId("pxSaveBtn").onclick = save;
  byId("pxMoviesBtn").onclick = async () => {
    ready();
    await saveNow();
    await openShelf(shelf);
  };
  initKeys(studio, {
    undo: () => void undo(),
    redo: () => void redo(),
    togglePlay,
    turnBy: (pages) => selectPage(pixel.movie.current + pages),
    other(e) {
      if (e.key === "+" || e.key === "=") zoomMiddle(ZOOM_STEP);
      else if (e.key === "-") zoomMiddle(1 / ZOOM_STEP);
      else onSelectionKey(e);
    },
  });
}
