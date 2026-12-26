import { makeCanvas } from "../dom.ts";
import type { Film } from "./film.ts";
import type { GifJob } from "./gif-worker.ts";
import GifWorker from "./gif-worker.ts?worker&inline";

/** Make a GIF of a movie. Progress runs from 0 to 1. */
export async function makeGif({ pageCount, fps, gifSize: { width, height }, paint }: Film, onProgress: (done: number) => void): Promise<Blob> {
  const worker = new GifWorker();
  const send = (job: GifJob, transfer: Transferable[] = []): Promise<Uint8Array<ArrayBuffer> | null> =>
    new Promise((resolve, reject) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = () => reject(new Error("Couldn't make the GIF"));
      worker.postMessage(job, transfer);
    });

  try {
    await send({ do: "start", width, height, delay: Math.round(100 / fps) });
    const ctx = makeCanvas(width, height);
    let done = 0;
    for (const pass of ["count", "add"] as const) {
      for (let page = 0; page < pageCount; page++) {
        await paint(ctx, page);
        const pixels = ctx.getImageData(0, 0, width, height).data;
        await send({ do: pass, pixels }, [pixels.buffer]);
        onProgress(++done / (pageCount * 2));
      }
    }
    return new Blob([(await send({ do: "finish" }))!], { type: "image/gif" });
  } finally {
    worker.terminate();
  }
}
