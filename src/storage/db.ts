import type { Mark } from "../marks/mark.ts";
import type { SceneId } from "../types.ts";

// Movies live in the browser's own database (IndexedDB), which has room for many
// movies and stores pictures as files, unlike the 5 MB of text localStorage allows.

export interface SavedMovie {
  id: string;
  fps: number;
  pages: { id: string; scene: SceneId }[];
  cover: Blob | null;
  updated: number;
}

/** What a page shows, and the marks it is made of. */
export interface Drawing {
  picture: Blob;
  marks: readonly Mark[];
}

const MOVIES = "movies";
const DRAWINGS = "drawings";

function answer<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let database: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!database) {
    const request = indexedDB.open("wiggle-studio", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(MOVIES, { keyPath: "id" });
      request.result.createObjectStore(DRAWINGS);
    };
    database = answer(request);
    // Allow another try later if this one fails.
    database.catch(() => { database = null; });
  }
  return database;
}

/** Newest first. */
export async function listMovies(): Promise<SavedMovie[]> {
  const store = (await open()).transaction(MOVIES).objectStore(MOVIES);
  const movies: SavedMovie[] = await answer(store.getAll());
  return movies.sort((a, b) => b.updated - a.updated);
}

/** A drawing saved before marks were remembered is only a picture. */
export async function loadDrawings(ids: string[]): Promise<(Drawing | Blob | null)[]> {
  const store = (await open()).transaction(DRAWINGS).objectStore(DRAWINGS);
  return Promise.all(ids.map(async (id) => (await answer<Drawing | Blob | undefined>(store.get(id))) ?? null));
}

/** Change the database, all together or not at all. */
async function write(change: (movies: IDBObjectStore, drawings: IDBObjectStore) => void): Promise<void> {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction([MOVIES, DRAWINGS], "readwrite");
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    change(transaction.objectStore(MOVIES), transaction.objectStore(DRAWINGS));
  });
}

/** Save a movie and its changed drawings, and remove the ones it no longer uses. */
export function saveMovie(movie: SavedMovie, changed: Map<string, Drawing>, unused: string[]): Promise<void> {
  return write((movies, drawings) => {
    for (const [id, drawing] of changed) drawings.put(drawing, id);
    for (const id of unused) drawings.delete(id);
    movies.put(movie);
  });
}

export function deleteMovie(movie: SavedMovie): Promise<void> {
  return write((movies, drawings) => {
    for (const page of movie.pages) drawings.delete(page.id);
    movies.delete(movie.id);
  });
}
