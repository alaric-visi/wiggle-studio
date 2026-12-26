import { all, byId } from "../dom.ts";
import { on } from "../events.ts";
import { addPageAtEnd, selectPage } from "../movie/pages.ts";
import { state } from "../state.ts";

const thumbs = byId("thumbs");

function buildStrip(): void {
  const buttons = state.pages.map((page, i) => {
    const button = document.createElement("button");
    button.className = "thumb";
    button.title = `Page ${i + 1}`;
    const number = document.createElement("b");
    number.textContent = String(i + 1);
    button.append(page.thumb, number);
    button.onclick = () => void selectPage(i);
    return button;
  });

  const add = document.createElement("button");
  add.className = "add-thumb";
  add.textContent = "+";
  add.title = "Add an empty page at the end";
  add.onclick = addPageAtEnd;
  thumbs.replaceChildren(...buttons, add);
  markThumb();
}

/** Highlight the current page's thumbnail and scroll it into view. */
function markThumb(): void {
  const items = all(".thumb", thumbs);
  items.forEach((el, i) => el.classList.toggle("on", i === state.current));
  const el = items[state.current];
  if (!el) return;
  const left = el.offsetLeft;
  const right = left + el.offsetWidth;
  if (left < thumbs.scrollLeft || right > thumbs.scrollLeft + thumbs.clientWidth) {
    thumbs.scrollLeft = left - 20;
  }
}

export function initStrip(): void {
  on("pages", buildStrip);
  on("turn", markThumb);
}
