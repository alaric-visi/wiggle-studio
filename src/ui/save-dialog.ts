import { byId, makeCanvas, toPng } from "../dom.ts";
import { emit } from "../events.ts";
import { dateStamp, download } from "../export/download.ts";
import type { Film } from "../export/film.ts";
import { makeGif } from "../export/save-gif.ts";
import { canSaveVideo, makeVideo, videoExtension } from "../export/save-video.ts";
import { play } from "../sound.ts";
import { dialogById } from "./dialogs.ts";

/** What the dialog needs from the studio that opens it. */
export interface SaveSource {
  /** Used in the file name: my-<name>-movie-… */
  name: string;
  film: Film;
  currentPage: number;
  /** Runs the saving, in case the studio has to keep its movie still meanwhile. */
  run?(work: () => Promise<void>): Promise<void>;
}

const HINT = "A movie plays all your pages. A picture saves just this one.";

type Maker = (film: Film, onProgress: (done: number) => void) => Promise<Blob>;

const dialog = dialogById("saveDialog");
const message = byId("saveText");
const progress = byId<HTMLProgressElement>("saveProgress");
let source: SaveSource | null = null;

export function openSaveDialog(from: SaveSource): void {
  source = from;
  message.textContent = HINT;
  dialog.showModal();
}

async function save(what: "movie" | "picture", extension: string, working: string, make: Maker): Promise<void> {
  if (!source) return;
  const { name, film, run = (work) => work() } = source;
  message.textContent = working;
  progress.value = 0;
  progress.hidden = false;
  dialog.classList.add("busy");
  await run(async () => {
    try {
      download(`my-${name}-${what}-${dateStamp()}.${extension}`, await make(film, (done) => { progress.value = done; }));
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

function saveMovie(extension: string, working: string, make: Maker): void {
  if (source && source.film.pageCount < 2) message.textContent = "A movie needs at least two pages. Add another page first!";
  else void save("movie", extension, working, make);
}

async function makePicture(film: Film): Promise<Blob> {
  const ctx = makeCanvas(film.fullSize.width, film.fullSize.height);
  await film.paint(ctx, source!.currentPage);
  return toPng(ctx.canvas);
}

export function initSaveDialog(): void {
  byId("saveGifBtn").onclick = () => saveMovie("gif", "Making your movie…", makeGif);
  const videoButton = byId("saveVideoBtn");
  videoButton.hidden = !canSaveVideo;
  videoButton.onclick = () => saveMovie(videoExtension, "Filming your movie… keep this window open!", makeVideo);
  byId("savePicBtn").onclick = () => void save("picture", "png", "Making your picture…", makePicture);
}
