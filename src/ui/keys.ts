interface Shortcuts {
  undo(): void;
  redo(): void;
  togglePlay(): void;
  /** Go forwards or back by a page. */
  turnBy(pages: number): void;
  /** Any other key pressed by itself. */
  other?(e: KeyboardEvent): void;
}

export const isDialogOpen = (): boolean => document.querySelector("dialog[open]") !== null;

/** The keyboard shortcuts of a studio. They only work while it is the one on show. */
export function initKeys(studio: HTMLElement, shortcuts: Shortcuts): void {
  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement;
    if (studio.hidden || isDialogOpen() || target instanceof HTMLInputElement) return;
    const key = e.key.toLowerCase();

    if (e.metaKey || e.ctrlKey) {
      if (key !== "z" && key !== "y") return;
      e.preventDefault();
      if (key === "y" || e.shiftKey) shortcuts.redo();
      else shortcuts.undo();
    } else if (key === " " && !target.matches("button:focus-visible")) {
      // Space presses a button reached with the keyboard; anywhere else it plays.
      e.preventDefault();
      shortcuts.togglePlay();
    } else if (key === "arrowright") shortcuts.turnBy(1);
    else if (key === "arrowleft") shortcuts.turnBy(-1);
    else shortcuts.other?.(e);
  });
}
