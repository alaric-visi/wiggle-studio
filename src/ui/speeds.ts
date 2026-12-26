import { showSticker } from "../art/stickers.ts";
import { makeCanvas, mark } from "../dom.ts";
import { play } from "../sound.ts";

const SPEEDS = [
  { fps: 3, name: "Turtle: slow", sticker: "turtle" },
  { fps: 6, name: "Bunny: medium", sticker: "bunny" },
  { fps: 12, name: "Rocket: fast", sticker: "rocket" },
] as const;

/** Fill an element with speed buttons. Returns a function that highlights the current speed. */
export function speedButtons(host: HTMLElement, get: () => number, set: (fps: number) => void): () => void {
  const buttons = SPEEDS.map(({ fps, name, sticker }) => {
    const button = document.createElement("button");
    button.title = name;
    button.setAttribute("aria-label", name);
    const picture = makeCanvas(88, 88);
    button.append(picture.canvas);
    void showSticker(picture, sticker, "");
    button.onclick = () => {
      set(fps);
      play("tap");
    };
    return { button, fps };
  });
  host.replaceChildren(...buttons.map(({ button }) => button));
  return () => {
    for (const { button, fps } of buttons) mark(button, fps === get());
  };
}
