import { byId, mark } from "../dom.ts";
import { on } from "../events.ts";
import { history, redo, undo, whileLocked } from "../movie/edit.ts";
import { wigglePage } from "../movie/magic.ts";
import { filmOf } from "../movie/page.ts";
import { addPage, deletePage, duplicatePage, turnTo } from "../movie/pages.ts";
import { ready, setFps, togglePlay } from "../movie/playback.ts";
import { play } from "../sound.ts";
import { state } from "../state.ts";
import { saveNow, shelf } from "../storage/library.ts";
import { repaint } from "../drawing/view.ts";
import { initKeys } from "./keys.ts";
import { openShelf } from "./movies-dialog.ts";
import { openSaveDialog } from "./save-dialog.ts";
import { speedButtons } from "./speeds.ts";

function initPlayButton(): void {
  const button = byId("playBtn");
  const label = byId("playLbl");
  button.onclick = togglePlay;
  on("playing", () => {
    button.classList.toggle("stop", state.playing);
    label.textContent = state.playing ? "Stop" : "Play";
    document.body.classList.toggle("playing", state.playing);
  });
}

function initToggles(): void {
  const ghost = byId("ghostBtn");
  ghost.onclick = () => {
    state.ghost = !state.ghost;
    mark(ghost, state.ghost);
    repaint();
    play("tap");
  };
}

function initPageButtons(): void {
  const undoButton = byId<HTMLButtonElement>("undoBtn");
  const redoButton = byId<HTMLButtonElement>("redoBtn");
  const deleteButton = byId<HTMLButtonElement>("delBtn");
  undoButton.onclick = () => void undo();
  redoButton.onclick = () => void redo();
  deleteButton.onclick = deletePage;
  byId("addBtn").onclick = addPage;
  byId("dupBtn").onclick = () => void duplicatePage();
  byId("wiggleBtn").onclick = () => void wigglePage();
  on("history", () => {
    undoButton.disabled = !history.canUndo;
    redoButton.disabled = !history.canRedo;
  });
  on("pages", () => { deleteButton.disabled = state.pages.length < 2; });
}

function initDialogButtons(): void {
  byId("saveBtn").onclick = () => {
    if (!ready()) return;
    openSaveDialog({ name: "wiggle", film: filmOf(state.pages, state.fps), currentPage: state.current, run: whileLocked });
  };
  byId("moviesBtn").onclick = async () => {
    if (!ready()) return;
    await saveNow();
    await openShelf(shelf);
  };
}

/** The top bar, the page buttons and the keyboard. */
export function initControls(): void {
  on("speed", speedButtons(byId("speeds"), () => state.fps, setFps));
  initPlayButton();
  initToggles();
  initPageButtons();
  initDialogButtons();
  initKeys(byId("wiggleApp"), {
    undo: () => void undo(),
    redo: () => void redo(),
    togglePlay,
    turnBy: (pages) => { if (ready()) void turnTo(state.current + pages); },
  });
}
