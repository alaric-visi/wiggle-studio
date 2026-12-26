import { all, byId } from "../dom";
import { addPage, deletePage, duplicatePage, goTo, undo, wipePage } from "../pages";
import { setFps, stop, togglePlay } from "../playback";
import { blip } from "../sound";
import { state } from "../state";
import { scheduleSave } from "../storage";
import { newDialog } from "./new-dialog";
import { render } from "./paper";
import { saveDialog } from "./save-dialog";

/** The top bar and the page buttons. */
export function initControls(): void {
  byId("playBtn").onclick = togglePlay;
  all(".speed .btn").forEach((b) => {
    b.onclick = () => {
      setFps(Number(b.dataset.fps));
      scheduleSave();
      blip(300 + state.fps * 40, 0.06);
    };
  });

  const onionButton = byId("onionBtn");
  onionButton.onclick = () => {
    state.onion = !state.onion;
    onionButton.classList.toggle("on", state.onion);
    render();
    blip(450, 0.05);
  };

  const soundWave = byId<SVGPathElement>("soundWave");
  byId("soundBtn").onclick = () => {
    state.soundOn = !state.soundOn;
    soundWave.style.display = state.soundOn ? "" : "none";
    blip(600, 0.06);
  };

  byId("undoBtn").onclick = undo;
  byId("addBtn").onclick = addPage;
  byId("dupBtn").onclick = duplicatePage;
  byId("clearBtn").onclick = wipePage;
  byId("delBtn").onclick = deletePage;
}

function onKey(e: KeyboardEvent): void {
  const openDialog = [newDialog, saveDialog].find((d) => !d.hidden);
  if (openDialog) {
    if (e.key === "Escape") openDialog.hidden = true;
    return;
  }
  if (e.target instanceof HTMLInputElement) return;

  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo();
  } else if (e.key === " ") {
    e.preventDefault();
    togglePlay();
  } else if (e.key === "ArrowRight") {
    stop();
    goTo(state.current + 1);
  } else if (e.key === "ArrowLeft") {
    stop();
    goTo(state.current - 1);
  }
}

export function initKeyboard(): void {
  document.addEventListener("keydown", onKey);
}
