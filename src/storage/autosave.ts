import { SAVE_DELAY } from "../config.ts";
import { emit } from "../events.ts";

export interface Autosaver {
  /** Something changed, so save soon. */
  schedule(): void;
  /** Save anything not yet saved. Saves run one after another, never at the same time. */
  now(): Promise<void>;
  /** There is nothing to save after all. */
  forget(): void;
}

export function autosaver(store: () => Promise<void>): Autosaver {
  let timer: number | undefined;
  let unsaved = false;
  let saving: Promise<void> = Promise.resolve();
  let warned = false;

  function now(): Promise<void> {
    clearTimeout(timer);
    saving = saving.then(async () => {
      if (!unsaved) return;
      unsaved = false;
      try {
        await store();
      } catch {
        unsaved = true;
        // Say so once, so nobody closes the tab believing their movie is safe.
        if (!warned) emit("notice", "I can't keep this movie here. Press Save to keep it!");
        warned = true;
      }
    });
    return saving;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void now();
  });

  return {
    now,
    schedule() {
      unsaved = true;
      clearTimeout(timer);
      timer = window.setTimeout(now, SAVE_DELAY);
    },
    forget() {
      clearTimeout(timer);
      unsaved = false;
    },
  };
}
