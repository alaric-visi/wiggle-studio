import { clearCanvas, makeCanvas, mark as markButton } from "../dom.ts";

interface Choice<Id extends string> {
  id: Id;
  label: string;
  /** Draw the picture on the button. */
  draw(ctx: CanvasRenderingContext2D): void | Promise<void>;
}

interface ChoiceOptions<Id extends string> {
  width: number;
  height: number;
  current?: () => Id | null;
  /** Whatever the pictures depend on, such as the color. They are drawn again when it changes. */
  look?: () => string;
  showLabels?: boolean;
  pick(id: Id): void;
}

export interface ChoiceGrid {
  /** Highlight the current choice. */
  mark(): void;
  /** Highlight the current choice, and draw the pictures if they are on show and out of date. */
  refresh(): void;
}

/** Fill an element with picture buttons to choose from. */
export function choiceGrid<Id extends string>(host: HTMLElement, choices: Choice<Id>[], options: ChoiceOptions<Id>): ChoiceGrid {
  const tiles = choices.map((choice) => {
    const button = document.createElement("button");
    const ctx = makeCanvas(options.width, options.height);
    button.className = "tile";
    button.title = choice.label;
    button.setAttribute("aria-label", choice.label);
    button.append(ctx.canvas);
    if (options.showLabels) button.append(choice.label);
    button.onclick = () => options.pick(choice.id);
    return { button, ctx, choice };
  });
  host.replaceChildren(...tiles.map((tile) => tile.button));

  const mark = (): void => {
    if (!options.current) return;
    const current = options.current();
    for (const { button, choice } of tiles) markButton(button, choice.id === current);
  };
  const draw = async (): Promise<void> => {
    for (const { ctx, choice } of tiles) {
      clearCanvas(ctx);
      await choice.draw(ctx);
    }
  };
  let drawn: string | null = null;
  return {
    mark,
    refresh() {
      mark();
      const look = options.look?.() ?? "";
      if (look === drawn || host.closest("[hidden]")) return;
      drawn = look;
      void draw();
    },
  };
}

/** A pair of buttons that switch something between true and false. */
export function initSwitch(host: HTMLElement, get: () => boolean, set: (value: boolean) => void): () => void {
  const buttons = [...host.querySelectorAll("button")];
  const mark = (): void => {
    for (const b of buttons) markButton(b, b.dataset.value === String(get()));
  };
  for (const b of buttons) b.onclick = () => set(b.dataset.value === "true");
  mark();
  return mark;
}
