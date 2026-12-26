import { byId } from "../dom.ts";
import { addPageAtEnd, selectPage } from "./movie.ts";
import { drawThumb } from "./page.ts";
import { on, pixel } from "./state.ts";
import type { PixelPage } from "./types.ts";

const host = byId("pxThumbs");

interface Thumb {
  button: HTMLButtonElement;
  canvas: HTMLCanvasElement;
  /** The page it shows. */
  page: PixelPage | null;
}

const thumbs: Thumb[] = [];

function addThumb(): void {
  const i = thumbs.length;
  const button = document.createElement("button");
  button.className = "thumb";
  button.title = `Page ${i + 1}`;
  const canvas = document.createElement("canvas");
  const number = document.createElement("b");
  number.textContent = String(i + 1);
  button.append(canvas, number);
  button.onclick = () => selectPage(i);
  host.insertBefore(button, host.lastChild);
  thumbs.push({ button, canvas, page: null });
}

/** Catch up with the movie, redrawing only the pages that changed. */
function update(): void {
  const { pages, current, grid } = pixel.movie;
  while (thumbs.length < pages.length) addThumb();
  while (thumbs.length > pages.length) thumbs.pop()!.button.remove();
  thumbs.forEach((thumb, i) => {
    if (thumb.page !== pages[i]) drawThumb(thumb.canvas, pages[i], grid);
    thumb.page = pages[i];
    thumb.button.classList.toggle("on", i === current);
  });

  const { offsetLeft: left, offsetWidth: width } = thumbs[current].button;
  if (left < host.scrollLeft || left + width > host.scrollLeft + host.clientWidth) host.scrollLeft = left - 20;
}

export function initStrip(): void {
  const add = document.createElement("button");
  add.className = "add-thumb";
  add.textContent = "+";
  add.title = "Add a new page at the end";
  add.onclick = addPageAtEnd;
  host.append(add);
  on("movie", update);
}
