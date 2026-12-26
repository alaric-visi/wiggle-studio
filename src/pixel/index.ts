import { initControls } from "./controls.ts";
import { initPointer } from "./pointer.ts";
import { initSelection } from "./selection.ts";
import { emit } from "./state.ts";
import { initAutosave, openLastMovie } from "./storage.ts";
import { initStrip } from "./strip.ts";
import { initTray } from "./tray.ts";
import { initView } from "./view.ts";

export { ready } from "./playback.ts";

/** Start Pixel Studio. True if this is a first visit. */
export async function initPixelStudio(): Promise<boolean> {
  // The interface listens first, so that opening a movie fills it in.
  initView();
  initStrip();
  initControls();
  initTray();
  initSelection();
  const firstVisit = await openLastMovie();
  emit("tool");
  initAutosave();
  initPointer();
  return firstVisit;
}
