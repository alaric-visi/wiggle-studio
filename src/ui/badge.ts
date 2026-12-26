import { byId } from "../dom";
import { state } from "../state";

const badge = byId("badge");
let timer: number | undefined;

export function showBadge(message: string): void {
  badge.textContent = message;
  badge.hidden = false;
}

export function hideBadge(): void {
  badge.hidden = true;
}

/** Show a message for a moment. */
export function flash(message: string): void {
  showBadge(message);
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!state.playing) hideBadge();
  }, 1800);
}
