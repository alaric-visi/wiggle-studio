# Wiggle Studio: the big graphics plan

**Goal:** far more detailed drawings, more to play with, and an interface a
7-year-old can use alone, without the app struggling on an 8 GB computer.

## Where memory went before

| What | Old cost |
| --- | --- |
| One page (800×500) | 1.6 MB, always held uncompressed |
| Undo | up to 20 full-page snapshots **per page** = 32 MB per page |
| 50-page movie, worst case | about **1.7 GB** |
| Autosave | every page re-encoded on every change, into a ~5 MB browser limit, failing silently |
| GIF export | all pages in memory at once, freezing the screen |

Quadrupling the pixels on top of that would have needed about 6.7 GB. So the
memory model changes first, and the detail is paid for with what that frees.

## The budget

Page size goes to **1600×1000** (4× the pixels, 6.4 MB uncompressed).

| Part | Rule | Limit |
| --- | --- | --- |
| Working canvases | 2 on screen + 2 for the stroke being drawn | 26 MB |
| Open pages | only the 12 most recently used stay uncompressed | 77 MB |
| Other pages | kept as compressed PNGs, opened when needed | ~0.1–2 MB each |
| Undo and redo | only the changed rectangle is kept; one shared budget | 64 MB |
| Picking things up | up to 5 canvases while dragging, 3 freed on letting go | 32 MB |
| Scenes and textures | 4 scenes and a few small tiles | ~32 MB |
| **Total canvas memory** | | **about 230 MB, plus the compressed pages** |

It no longer grows by 34 MB with each page. All limits are in `src/config.ts`.

That is canvas memory only. The browser adds its own, so the results below
measure whole processes.

## The steps

1. **Refactor.** Drawing code stops calling the interface directly: it announces
   what changed (`events.ts`) and the interface listens. Tools, brushes, fills,
   shapes, stickers and scenes become lists of entries, so adding one means adding
   one entry, not editing `if` chains. Undo becomes a list of reversible changes.
2. **Detail.** Textured brushes, smoothed lines, pattern fills, painted scenes
   and shaded vector stickers that stay sharp at any size.
3. **Function.** Redo, undo for binned pages, shapes, mirror drawing, stickers
   that can be moved, turned and resized, one-tap animation, a movie shelf, video export.
4. **Interface.** Seven big tools on the left, one tray on the right showing only
   what the chosen tool needs, real brush previews, and nothing that loses work.
5. **Editing.** Pages remember what they are made of, so anything on them can be
   picked up and changed later, not only the last sticker.
6. **Proof.** Tests for the logic, then timing and memory checks on an 8 GB Mac.

## What we measured

Chrome on an 8 GB Mac, December 2026. Same test for both versions: a movie grown
to 60 pages with 10 strokes on each. Figures are for the page's own process; the
graphics process, which Chrome shares between tabs, is separate and was about
300 MB for the new version.

| Pages | Version 1 | Now |
| --- | --- | --- |
| 20 | 284 MB | 285 MB |
| 40 | 677 MB | 389 MB |
| 50 | 873 MB | 371 MB |
| 60 | 1,072 MB, still climbing | 392 MB, level |

- Every brush, at its biggest size, painted at 60 frames a second.
- Playback at Rocket speed (12 pages a second) dropped no pages on a 60-page movie.
- Dragging ran at 60 frames a second, even with 36 of the biggest strokes on the
  page. Picking up from a page that full took 0.6 seconds the first time; with 12
  such strokes it took 0.2. Letting go took under 0.03.
- A 60-page movie was ready to draw on about a quarter of a second after opening.

Not measured: Safari, Firefox, a real tablet or phone, and slower computers than
this Mac.

## Added later: Pixel Studio

A second studio for pixel art, brought in from a separate version of this project
and rebuilt to follow the same rules as Wiggle Studio.

- **A page is a list of pieces** (stickers, lines, boxes, fills), not one flat
  picture, so every one of them can be picked up again.
- **Pieces and pages are never changed in place.** Undo keeps the whole movie from
  before each change, and that is cheap because everything unchanged is shared.
- **It starts only when it is opened**, so it costs Wiggle Studio nothing.
- **Exports use whole-number sizes** (640×400 and 1280×800), and a color with its own
  place in a GIF's palette is never swapped for a similar one.
