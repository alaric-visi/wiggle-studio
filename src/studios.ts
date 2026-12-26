import { all, byId } from "./dom.ts";
import { emit } from "./events.ts";
import { ready } from "./movie/playback.ts";
import { initPixelStudio, ready as pixelReady } from "./pixel/index.ts";
import { play } from "./sound.ts";

type Studio = "wiggle" | "pixel";

const wiggleApp = byId("wiggleApp");
const pixelApp = byId("pixelApp");

const fromAddress = (): Studio => (location.hash === "#pixel" ? "pixel" : "wiggle");
const onShow = (): Studio => (wiggleApp.hidden ? "pixel" : "wiggle");

let pixelStarted = false;

function show(studio: Studio): void {
  if (studio === onShow()) return;
  if (studio === "wiggle") pixelReady();
  else if (!ready()) {
    // Something is still being made in Wiggle Studio, so stay there.
    location.hash = "wiggle";
    return;
  }
  wiggleApp.hidden = studio !== "wiggle";
  pixelApp.hidden = studio !== "pixel";
  document.title = studio === "pixel" ? "Pixel Studio" : "Wiggle Studio";

  if (studio === "wiggle") emit("tool"); // draws the pictures in the tray, if it hasn't been seen yet
  else if (!pixelStarted) {
    // Only started when somebody wants it, so it costs nothing until then.
    pixelStarted = true;
    void initPixelStudio().then((firstVisit) => {
      if (firstVisit) emit("notice", "Press Play to launch the rocket!");
    });
  }
}

/** Switch studios with the buttons in the top bar, or by adding #pixel to the address. */
export function initStudios(): void {
  for (const button of all("[data-studio]")) {
    button.onclick = () => {
      play("page");
      location.hash = button.dataset.studio!;
    };
  }
  window.addEventListener("hashchange", () => show(fromAddress()));
  show(fromAddress());
}
