import { showSticker } from "../art/stickers.ts";
import { byId, makeCanvas, mark } from "../dom.ts";
import { on } from "../events.ts";
import { history, redo, undo } from "../movie/edit.ts";
import { wigglePage } from "../movie/magic.ts";
import { addPage, deletePage, duplicatePage, turnTo } from "../movie/pages.ts";
import { ready, setFps, togglePlay } from "../movie/playback.ts";
import { play } from "../sound.ts";
import { state } from "../state.ts";
import { repaint } from "../drawing/view.ts";

const SPEEDS = [
  { fps: 3, name: "Turtle: slow", sticker: "turtle" },
  { fps: 6, name: "Bunny: medium", sticker: "bunny" },
  { fps: 12, name: "Rocket: fast", sticker: "rocket" },
] as const;

function initSpeeds(): void {
  const buttons = SPEEDS.map(({ fps, name, sticker }) => {
    const button = document.createElement("button");
    button.title = name;
    button.setAttribute("aria-label", name);
    const picture = makeCanvas(88, 88);
    button.append(picture.canvas);
    void showSticker(picture, sticker, "");
    button.onclick = () => {
      setFps(fps);
      play("tap");
    };
    return { button, fps };
  });
  byId("speeds").append(...buttons.map(({ button }) => button));
  on("speed", () => {
    for (const { button, fps } of buttons) mark(button, fps === state.fps);
  });
}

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
  const sound = byId("soundBtn");
  sound.onclick = () => {
    state.soundOn = !state.soundOn;
    sound.setAttribute("aria-pressed", String(state.soundOn));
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

function onKey(e: KeyboardEvent): void {
  if (document.querySelector("dialog[open]")) return;
  const target = e.target as HTMLElement;
  if (target instanceof HTMLInputElement) return;
  const key = e.key.toLowerCase();

  if ((e.metaKey || e.ctrlKey) && (key === "z" || key === "y")) {
    e.preventDefault();
    void (key === "y" || e.shiftKey ? redo() : undo());
  } else if (key === " " && !target.matches("button:focus-visible")) {
    // Space presses a button reached with the keyboard; anywhere else it plays.
    e.preventDefault();
    togglePlay();
  } else if (key === "arrowright" || key === "arrowleft") {
    if (ready()) void turnTo(state.current + (key === "arrowright" ? 1 : -1));
  }
}

/** The top bar, the page buttons and the keyboard. */
export function initControls(): void {
  initSpeeds();
  initPlayButton();
  initToggles();
  initPageButtons();
  document.addEventListener("keydown", onKey);
}
