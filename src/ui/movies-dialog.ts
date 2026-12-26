import { byId } from "../dom.ts";
import { emit } from "../events.ts";
import { play } from "../sound.ts";
import type { Shelf, ShelfMovie } from "../storage/shelf.ts";
import { dialogById } from "./dialogs.ts";

const dialog = dialogById("moviesDialog");
const binDialog = dialogById("binDialog");
const host = byId("shelf");

/** Addresses of the covers on show, to be released when the shelf is rebuilt. */
let covers: string[] = [];

function card(shelf: Shelf, movie: ShelfMovie): HTMLElement {
  const holder = document.createElement("div");
  holder.className = "movie";
  holder.classList.toggle("on", movie.current);

  const open = document.createElement("button");
  open.className = "cover";
  const pages = movie.pageCount === 1 ? "1 page" : `${movie.pageCount} pages`;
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
    if (!movie.current) movie.open().catch(() => emit("notice", "Oh no, that movie won't open."));
  };
  holder.append(open);

  if (!movie.current) {
    const bin = document.createElement("button");
    bin.className = "grip bin";
    bin.title = "Throw this movie away";
    bin.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
    bin.onclick = () => askToBin(shelf, movie);
    holder.append(bin);
  }
  return holder;
}

function askToBin(shelf: Shelf, movie: ShelfMovie): void {
  byId("binYesBtn").onclick = async () => {
    binDialog.close();
    await movie.bin().catch(() => emit("notice", "Oops, that didn't work. Try again!"));
    play("bin");
    await fill(shelf);
  };
  binDialog.showModal();
}

async function fill(shelf: Shelf): Promise<void> {
  const movies = await shelf.list().catch(() => []);
  covers.forEach((address) => URL.revokeObjectURL(address));
  covers = [];
  const fresh = shelf.fresh.map(({ label, start }) => {
    const button = document.createElement("button");
    button.className = "cover fresh";
    button.innerHTML = "<b>+</b>";
    button.append(label);
    button.onclick = () => {
      dialog.close();
      play("addPage");
      void start();
    };
    return button;
  });
  host.replaceChildren(...fresh, ...movies.map((movie) => card(shelf, movie)));
}

export async function openShelf(shelf: Shelf): Promise<void> {
  await fill(shelf);
  dialog.showModal();
}
