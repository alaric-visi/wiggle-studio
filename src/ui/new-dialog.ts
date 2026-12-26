import { byId } from "../dom";
import { startFresh } from "../pages";
import { stop } from "../playback";

export const newDialog = byId("modal");

export function initNewDialog(): void {
  const keepButton = byId("noBtn");
  byId("newBtn").onclick = () => {
    stop();
    newDialog.hidden = false;
    keepButton.focus();
  };
  keepButton.onclick = () => { newDialog.hidden = true; };
  byId("yesBtn").onclick = () => {
    newDialog.hidden = true;
    startFresh();
  };
}
