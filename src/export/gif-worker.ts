import { GifEncoder } from "./gif.ts";

// Runs the encoder away from the page, so the app stays responsive while it works.

export type GifJob =
  | { do: "start"; width: number; height: number; delay: number }
  | { do: "count" | "add"; pixels: Uint8ClampedArray }
  | { do: "finish" };

let encoder: GifEncoder;

function run(job: GifJob): Uint8Array<ArrayBuffer> | null {
  switch (job.do) {
    case "start":
      encoder = new GifEncoder(job.width, job.height, job.delay);
      return null;
    case "count":
      encoder.countColors(job.pixels);
      return null;
    case "add":
      encoder.addPage(job.pixels);
      return null;
    case "finish":
      return encoder.finish();
  }
}

// Answer every job, so that the sender can wait before preparing the next page.
self.onmessage = (e: MessageEvent<GifJob>) => self.postMessage(run(e.data));
