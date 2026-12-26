import { GIF_HEIGHT, GIF_WIDTH } from "../config.ts";
import { flattenPage } from "../movie/page.ts";
import type { Page } from "../types.ts";
import type { GifJob } from "./gif-worker.ts";
import GifWorker from "./gif-worker.ts?worker&inline";

/** Make a GIF of the pages. Progress runs from 0 to 1. */
export async function makeGif(pages: Page[], fps: number, onProgress: (done: number) => void): Promise<Blob> {
  const worker = new GifWorker();
  const send = (job: GifJob, transfer: Transferable[] = []): Promise<Uint8Array<ArrayBuffer> | null> =>
    new Promise((resolve, reject) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = () => reject(new Error("Couldn't make the GIF"));
      worker.postMessage(job, transfer);
    });

  try {
    await send({ do: "start", width: GIF_WIDTH, height: GIF_HEIGHT, delay: Math.round(100 / fps) });
    let done = 0;
    for (const pass of ["count", "add"] as const) {
      for (const page of pages) {
        const ctx = await flattenPage(page, GIF_WIDTH, GIF_HEIGHT);
        const pixels = ctx.getImageData(0, 0, GIF_WIDTH, GIF_HEIGHT).data;
        await send({ do: pass, pixels }, [pixels.buffer]);
        onProgress(++done / (pages.length * 2));
      }
    }
    return new Blob([(await send({ do: "finish" }))!], { type: "image/gif" });
  } finally {
    worker.terminate();
  }
}
