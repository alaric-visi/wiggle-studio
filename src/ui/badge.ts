import { byId } from "../dom.ts";
import { on } from "../events.ts";

const badge = byId("badge");
let timer: number | undefined;

/** Show a message on the paper for a moment. */
function flash(message: string): void {
  badge.textContent = message;
  badge.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => { badge.hidden = true; }, 2600);
}

export function initBadge(): void {
  on("notice", flash);
}
