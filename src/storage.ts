import { STORAGE_KEY } from "./config";
import { makeFrame } from "./frame";
import { state } from "./state";
import type { Frame } from "./types";

interface SavedMovie {
  fps?: number;
  /** One PNG data URL per page. */
  frames: string[];
}

let timer: number | undefined;

/** Save the movie to this browser shortly after the last change. */
export function scheduleSave(): void {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    try {
      const movie: SavedMovie = {
        fps: state.fps,
        frames: state.frames.map((f) => f.canvas.toDataURL("image/png")),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(movie));
    } catch {
      // Storage is full or blocked: carry on without autosave.
    }
  }, 400);
}

function readSaved(): SavedMovie | null {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<SavedMovie> | null;
    if (!data || !Array.isArray(data.frames) || !data.frames.length) return null;
    return { fps: data.fps, frames: data.frames };
  } catch {
    return null;
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** The movie saved in this browser, or null if there isn't one. */
export async function loadMovie(): Promise<{ frames: Frame[]; fps?: number } | null> {
  const saved = readSaved();
  if (!saved) return null;
  const images = await Promise.all(saved.frames.map(loadImage));
  return { fps: saved.fps, frames: images.map((img) => makeFrame(img)) };
}
