import { all } from "../dom.ts";
import { on } from "../events.ts";

/** Each studio has one. Only the one on show can be seen. */
const badges = all(".badge");
let timer: number | undefined;

/** Show a message on the paper for a moment. */
function flash(message: string): void {
  for (const badge of badges) {
    badge.textContent = message;
    badge.hidden = false;
  }
  clearTimeout(timer);
  timer = window.setTimeout(() => { for (const badge of badges) badge.hidden = true; }, 2600);
}

export function initBadge(): void {
  on("notice", flash);
}
