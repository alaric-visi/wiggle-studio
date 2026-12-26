import { COLORS } from "../config.ts";
import { play } from "../sound.ts";

interface PaletteOptions {
  get(): string;
  /** A color was chosen. While the color picker is being dragged, `settled` is false until it stops. */
  set(hex: string, settled: boolean): void;
}

/** Fill an element with the paint colors, and a picker for any other. Returns a function that highlights the current one. */
export function colorPalette(host: HTMLElement, { get, set }: PaletteOptions): () => void {
  const swatches: HTMLElement[] = COLORS.map(({ name, hex }) => {
    const button = document.createElement("button");
    button.className = "color";
    button.style.setProperty("--color", hex);
    button.title = name;
    button.setAttribute("aria-label", name);
    button.dataset.color = hex;
    button.onclick = () => {
      play("tap");
      set(hex, true);
    };
    return button;
  });

  const any = document.createElement("label");
  any.className = "color any";
  any.title = "Pick any color";
  const input = document.createElement("input");
  input.type = "color";
  input.value = "#3A8DFF";
  input.setAttribute("aria-label", "Pick any color");
  // Dragging in the picker sends a stream of colors: show one per screen refresh, and tap once at the end.
  let frame = 0;
  input.addEventListener("input", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => set(input.value.toUpperCase(), false));
  });
  input.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    play("tap");
    set(input.value.toUpperCase(), true);
  });
  any.append(input);
  swatches.push(any);
  host.replaceChildren(...swatches);

  return () => {
    const chosen = swatches.find((s) => s.dataset.color === get()) ?? any;
    for (const s of swatches) s.classList.toggle("on", s === chosen);
  };
}
