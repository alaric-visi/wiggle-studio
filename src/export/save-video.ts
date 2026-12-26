import { HEIGHT, WIDTH } from "../config.ts";
import { context2d } from "../dom.ts";
import { drawPage, openPage } from "../movie/page.ts";
import type { Page } from "../types.ts";

const TYPES = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
/** Short movies repeat until they are at least this long, in seconds. */
const SHORTEST = 6;

const videoType = typeof MediaRecorder === "undefined" ? undefined : TYPES.find((type) => MediaRecorder.isTypeSupported(type));

export const canSaveVideo = videoType !== undefined;

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Film the pages at full size. This takes as long as the movie lasts. */
export async function makeVideo(pages: Page[], fps: number, onProgress: (done: number) => void): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = context2d(canvas);
  drawPage(ctx, pages[0], (await openPage(pages[0])).canvas, WIDTH, HEIGHT);

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: videoType, videoBitsPerSecond: 10_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const finished = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("Couldn't film the movie"));
  });

  const repeats = Math.max(1, Math.ceil((SHORTEST * fps) / pages.length));
  const total = repeats * pages.length;
  recorder.start(1000);
  const began = performance.now();
  try {
    for (let i = 0; i < total; i++) {
      const page = pages[i % pages.length];
      drawPage(ctx, page, (await openPage(page)).canvas, WIDTH, HEIGHT);
      onProgress((i + 1) / total);
      // Time each page from the start, so that small delays don't add up.
      await wait(Math.max(0, began + ((i + 1) * 1000) / fps - performance.now()));
    }
  } finally {
    recorder.stop();
    await finished;
    for (const track of stream.getTracks()) track.stop();
  }
  return new Blob(chunks, { type: videoType });
}

export const videoExtension = videoType?.startsWith("video/mp4") ? "mp4" : "webm";
