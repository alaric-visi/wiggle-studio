/** A movie ready to be saved, whichever studio made it. */
export interface Film {
  pageCount: number;
  /** Pages a second. */
  fps: number;
  gifSize: { width: number; height: number };
  /** The size of a video, or of a picture of one page. */
  fullSize: { width: number; height: number };
  /** Fill a canvas with a page. */
  paint(ctx: CanvasRenderingContext2D, page: number): void | Promise<void>;
}
