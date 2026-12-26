import { emit } from "../events.ts";
import { play as playSound } from "../sound.ts";
import { state } from "../state.ts";
import { openPage } from "./page.ts";

/** How many pages to have ready ahead of the one showing. */
const LOOKAHEAD = 5;

let timer: number | undefined;

function openAhead(): void {
  for (let i = 1; i <= Math.min(LOOKAHEAD, state.pages.length - 1); i++) {
    void openPage(state.pages[(state.current + i) % state.pages.length]).catch(() => {});
  }
}

function showNext(): void {
  const next = (state.current + 1) % state.pages.length;
  // If the next page is still loading, hold this one a moment longer rather than flash blank.
  if (state.pages[next].canvas) {
    state.current = next;
    emit("turn");
  }
  openAhead();
}

function startTimer(): void {
  clearInterval(timer);
  timer = window.setInterval(showNext, 1000 / state.fps);
}

export function play(): void {
  if (state.pages.length < 2) {
    emit("notice", "Add another page to make it move!");
    return;
  }
  emit("settle");
  state.playing = true;
  openAhead();
  startTimer();
  emit("playing");
  playSound("play");
}

/** Stop the movie. Does nothing if it isn't playing. */
export function stop(): void {
  if (!state.playing) return;
  clearInterval(timer);
  state.playing = false;
  emit("playing");
  emit("turn");
}

/**
 * Call this before changing the movie or moving about in it: it finishes anything
 * half done and stops playing. False if a bigger change is still under way.
 */
export function ready(): boolean {
  if (state.locked) return false;
  emit("settle");
  stop();
  return true;
}

export function togglePlay(): void {
  if (state.playing) stop();
  else if (ready()) play();
}

export function setFps(fps: number): void {
  state.fps = fps;
  if (state.playing) startTimer();
  emit("speed");
}
