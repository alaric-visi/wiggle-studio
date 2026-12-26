import type { Page } from "./types.ts";

/** Announcements from the movie to whoever is interested, mostly the interface. */
interface Events {
  /** Pages were added, removed, moved or replaced. */
  pages: undefined;
  /** A different page is showing, or its drawing has just loaded. */
  turn: undefined;
  /** This page's drawing changed. */
  ink: Page;
  /** Some page's background scene changed. */
  scene: undefined;
  /** What undo and redo can do has changed. */
  history: undefined;
  /** Playback started or stopped. */
  playing: undefined;
  /** The movie plays at a different speed. */
  speed: undefined;
  /** The tool or one of its options changed. */
  tool: undefined;
  /** Finish anything half done, such as a sticker that isn't stuck down yet. */
  settle: undefined;
  /** Show the child a short message. */
  notice: string;
}

interface Announcer<E> {
  on<K extends keyof E>(name: K, listener: (detail: E[K]) => void): void;
  emit<K extends keyof E>(name: K, ...detail: E[K] extends undefined ? [] : [E[K]]): void;
}

export function announcer<E>(): Announcer<E> {
  const listeners = new Map<keyof E, ((detail: never) => void)[]>();
  return {
    on(name, listener) {
      listeners.set(name, [...(listeners.get(name) ?? []), listener]);
    },
    emit(name, ...detail) {
      for (const listener of listeners.get(name) ?? []) listener(detail[0] as never);
    },
  };
}

export const { on, emit } = announcer<Events>();
