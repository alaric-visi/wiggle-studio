import { byId } from "./dom";
import { blip } from "./sound";
import { state } from "./state";
import { flash, hideBadge, showBadge } from "./ui/badge";
import { render } from "./ui/paper";
import { markThumb, updateButtons } from "./ui/strip";

const PLAY_ICON = '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>';
const STOP_ICON = '<rect x="6" y="5" width="12" height="14" rx="2" fill="currentColor"/>';

const button = byId("playBtn");
const icon = byId<SVGSVGElement>("playIcon");
const label = byId("playLbl");
let timer: number | undefined;

function startTimer(): void {
  clearInterval(timer);
  timer = window.setInterval(() => {
    state.current = (state.current + 1) % state.frames.length;
    render();
    markThumb();
  }, 1000 / state.fps);
}

export function play(): void {
  if (state.frames.length < 2) {
    flash("Add another page to make it move!");
    return;
  }
  state.playing = true;
  startTimer();
  render();
  button.className = "btn stop";
  icon.innerHTML = STOP_ICON;
  label.textContent = "Stop";
  showBadge("Playing…");
  blip(523, 0.12, "triangle");
  setTimeout(() => blip(784, 0.12, "triangle"), 110);
}

/** Stop the movie. Does nothing if it isn't playing. */
export function stop(): void {
  if (!state.playing) return;
  clearInterval(timer);
  state.playing = false;
  button.className = "btn go";
  icon.innerHTML = PLAY_ICON;
  label.textContent = "Play";
  hideBadge();
  render();
  updateButtons();
}

export function togglePlay(): void {
  if (state.playing) stop();
  else play();
}

export function setFps(fps: number): void {
  state.fps = fps;
  document.querySelectorAll<HTMLElement>(".speed .btn").forEach((b) => {
    b.classList.toggle("on", Number(b.dataset.fps) === fps);
  });
  if (state.playing) play();
}
