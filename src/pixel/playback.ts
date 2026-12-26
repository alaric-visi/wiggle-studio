import { emit as announce } from "../events.ts";
import { play as playSound } from "../sound.ts";
import { emit, pixel } from "./state.ts";

let timer: number | undefined;

function startTimer(): void {
  clearInterval(timer);
  timer = window.setInterval(() => {
    const { movie } = pixel;
    pixel.movie = { ...movie, current: (movie.current + 1) % movie.pages.length };
    emit("movie");
  }, 1000 / pixel.fps);
}

/** Stop the movie. Does nothing if it isn't playing. */
export function stop(): void {
  if (!pixel.playing) return;
  clearInterval(timer);
  pixel.playing = false;
  emit("playing");
}

/** Call this before changing the movie or moving about in it: it finishes anything half done and stops playing. */
export function ready(): void {
  emit("settle");
  stop();
}

export function togglePlay(): void {
  if (pixel.playing) {
    stop();
    return;
  }
  ready();
  if (pixel.movie.pages.length < 2) {
    announce("notice", "Add another page to make it move!");
    return;
  }
  pixel.playing = true;
  startTimer();
  emit("playing");
  playSound("play");
}

export function setFps(fps: number): void {
  pixel.fps = fps;
  if (pixel.playing) startTimer();
  emit("speed");
}
