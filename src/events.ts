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

type Listener<K extends keyof Events> = (detail: Events[K]) => void;

const listeners: { [K in keyof Events]?: Listener<K>[] } = {};

export function on<K extends keyof Events>(name: K, listener: Listener<K>): void {
  ((listeners[name] ??= []) as Listener<K>[]).push(listener);
}

export function emit<K extends keyof Events>(name: K, ...detail: Events[K] extends undefined ? [] : [Events[K]]): void {
  for (const listener of listeners[name] ?? []) listener(detail[0] as Events[K]);
}
