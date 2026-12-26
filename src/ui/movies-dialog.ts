import { byId } from "../dom.ts";
import { emit } from "../events.ts";
import { ready } from "../movie/playback.ts";
import { play } from "../sound.ts";
import { deleteMovie, listMovies, type SavedMovie } from "../storage/db.ts";
import { isCurrentMovie, newMovie, openMovie, saveNow } from "../storage/library.ts";
import { dialogById } from "./dialogs.ts";

const dialog = dialogById("moviesDialog");
const binDialog = dialogById("binDialog");
const shelf = byId("shelf");

/** Addresses of the covers on show, to be released when the shelf is rebuilt. */
let covers: string[] = [];

function card(movie: SavedMovie): HTMLElement {
  const holder = document.createElement("div");
  holder.className = "movie";
  holder.classList.toggle("on", isCurrentMovie(movie));

  const open = document.createElement("button");
  open.className = "cover";
  const pages = movie.pages.length === 1 ? "1 page" : `${movie.pages.length} pages`;
  open.title = `Open this movie (${pages})`;
  if (movie.cover) {
    const image = new Image();
    image.src = URL.createObjectURL(movie.cover);
    image.alt = "";
    covers.push(image.src);
    open.append(image);
  }
  open.append(pages);
  open.onclick = () => {
    dialog.close();
    play("page");
    if (!isCurrentMovie(movie)) openMovie(movie).catch(() => emit("notice", "Oh no, that movie won't open."));
  };
  holder.append(open);

  if (!isCurrentMovie(movie)) {
    const bin = document.createElement("button");
    bin.className = "grip bin";
    bin.title = "Throw this movie away";
    bin.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
    bin.onclick = () => askToBin(movie);
    holder.append(bin);
  }
  return holder;
}

function askToBin(movie: SavedMovie): void {
  byId("binYesBtn").onclick = async () => {
    binDialog.close();
    await deleteMovie(movie).catch(() => emit("notice", "Oops, that didn't work. Try again!"));
    play("bin");
    await fillShelf();
  };
  binDialog.showModal();
}

async function fillShelf(): Promise<void> {
  const movies = await listMovies().catch(() => []);
  covers.forEach((address) => URL.revokeObjectURL(address));
  covers = [];
  const fresh = document.createElement("button");
  fresh.className = "cover fresh";
  fresh.innerHTML = "<b>+</b>New movie";
  fresh.onclick = () => {
    dialog.close();
    play("addPage");
    void newMovie();
  };
  shelf.replaceChildren(fresh, ...movies.map(card));
}

export function initMoviesDialog(): void {
  byId("moviesBtn").onclick = async () => {
    if (!ready()) return;
    await saveNow();
    await fillShelf();
    dialog.showModal();
  };
}
