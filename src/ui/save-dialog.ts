import { HEIGHT, WIDTH } from "../config.ts";
import { byId, toPng } from "../dom.ts";
import { emit } from "../events.ts";
import { dateStamp, download } from "../export/download.ts";
import { makeGif } from "../export/save-gif.ts";
import { canSaveVideo, makeVideo, videoExtension } from "../export/save-video.ts";
import { whileLocked } from "../movie/edit.ts";
import { flattenPage } from "../movie/page.ts";
import { ready } from "../movie/playback.ts";
import { play } from "../sound.ts";
import { currentPage, state } from "../state.ts";
import { dialogById } from "./dialogs.ts";

const HINT = "A movie plays all your pages. A picture saves just this one.";

type Maker = (onProgress: (done: number) => void) => Promise<Blob>;

const dialog = dialogById("saveDialog");
const message = byId("saveText");
const progress = byId<HTMLProgressElement>("saveProgress");

async function save(filename: string, working: string, make: Maker): Promise<void> {
  message.textContent = working;
  progress.value = 0;
  progress.hidden = false;
  dialog.classList.add("busy");
  await whileLocked(async () => {
    try {
      download(filename, await make((done) => { progress.value = done; }));
      dialog.close();
      emit("notice", "Saved! Great job!");
      play("saved");
    } catch {
      message.textContent = "Oh no, that didn't work. Please try again.";
    }
  });
  progress.hidden = true;
  dialog.classList.remove("busy");
}

function saveMovie(filename: string, working: string, make: Maker): void {
  if (state.pages.length < 2) message.textContent = "A movie needs at least two pages. Add another page first!";
  else void save(filename, working, make);
}

async function makePicture(): Promise<Blob> {
  const { canvas } = await flattenPage(currentPage(), WIDTH, HEIGHT);
  return toPng(canvas);
}

export function initSaveDialog(): void {
  byId("saveBtn").onclick = () => {
    if (!ready()) return;
    message.textContent = HINT;
    dialog.showModal();
  };
  byId("saveGifBtn").onclick = () =>
    saveMovie(`my-wiggle-movie-${dateStamp()}.gif`, "Making your movie…", (done) => makeGif(state.pages, state.fps, done));
  const videoButton = byId("saveVideoBtn");
  videoButton.hidden = !canSaveVideo;
  videoButton.onclick = () =>
    saveMovie(`my-wiggle-movie-${dateStamp()}.${videoExtension}`, "Filming your movie… keep this window open!", (done) => makeVideo(state.pages, state.fps, done));
  byId("savePicBtn").onclick = () =>
    void save(`my-wiggle-picture-${dateStamp()}.png`, "Making your picture…", makePicture);
}
