import { GIF_HEIGHT, GIF_WIDTH, HEIGHT, WIDTH } from "../config";
import { byId, context2d } from "../dom";
import { dateStamp, download } from "../export/download";
import { encodeGif } from "../export/gif";
import { flatten } from "../frame";
import { stop } from "../playback";
import { blip } from "../sound";
import { currentFrame, state } from "../state";
import { flash } from "./badge";

const HINT = "A movie plays all your pages. A picture saves just this page.";
const FAILED = "Oh no, that didn't work. Please try again.";

export const saveDialog = byId("saveModal");
const message = byId("saveText");

function save(filename: string, blob: Blob): void {
  download(filename, blob);
  saveDialog.hidden = true;
  flash("Saved! Great job!");
  blip(523, 0.1, "triangle");
  setTimeout(() => blip(659, 0.1, "triangle"), 100);
  setTimeout(() => blip(784, 0.16, "triangle"), 200);
}

function saveMovie(): void {
  if (state.frames.length < 2) {
    message.textContent = "A movie needs at least two pages. Add another page first!";
    return;
  }
  message.textContent = "Making your movie…";
  // Let the message appear before the encoder ties up the page.
  setTimeout(() => {
    try {
      const pages = state.frames.map(
        (f) => context2d(flatten(f, GIF_WIDTH, GIF_HEIGHT)).getImageData(0, 0, GIF_WIDTH, GIF_HEIGHT).data,
      );
      const gif = encodeGif(pages, GIF_WIDTH, GIF_HEIGHT, Math.round(100 / state.fps));
      save(`my-wiggle-movie-${dateStamp()}.gif`, new Blob([gif], { type: "image/gif" }));
    } catch {
      message.textContent = FAILED;
    }
  }, 30);
}

function savePicture(): void {
  flatten(currentFrame(), WIDTH, HEIGHT).toBlob((blob) => {
    if (blob) save(`my-wiggle-picture-${dateStamp()}.png`, blob);
    else message.textContent = FAILED;
  }, "image/png");
}

export function initSaveDialog(): void {
  const movieButton = byId("saveMovieBtn");
  byId("saveBtn").onclick = () => {
    stop();
    message.textContent = HINT;
    saveDialog.hidden = false;
    movieButton.focus();
  };
  movieButton.onclick = saveMovie;
  byId("savePicBtn").onclick = savePicture;
  byId("saveCloseBtn").onclick = () => { saveDialog.hidden = true; };
}
