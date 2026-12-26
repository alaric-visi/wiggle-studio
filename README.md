# Wiggle Studio

A flipbook animation studio for children of about 7. Draw on paper pages, put down stickers, tap **Wiggle it!** and watch it move. It is one HTML file with no runtime dependencies and makes no network requests: everything stays in the browser.

![Wiggle Studio main workspace showing the bouncy ball sample movie with onion-skinning, 12 brushes, 24 colors, and the 10-page flipbook strip](docs/screenshots/studio-overview.png)

## What's in it

- **Paper**: 1600×1000 pixels, up to 120 pages, with the last two pages showing faintly behind ("Ghost").
- **Everything stays editable**: tap any sticker, letter, shape, line or fill to pick it up, then move, turn, resize, flip, recolor or delete it. The Move tool picks up anything; the Stickers and Shapes tools pick up their own kind.
- **12 brushes**: crayon, pencil, felt tip, paint, water, spray, rainbow, glitter, neon, fur, bubbles and grass, each in three sizes, plus an eraser and mirror drawing.
- **8 fills**: plain, shaded and patterned, all in the chosen color.
- **8 shapes**, colored in or outlined.
- **Stickers**: 63 pictures on 7 sheets, plus letters, numbers, ! and ? in any color.
- **9 painted scenes** to go behind one page or all of them.
- **One-tap animation**: *Wiggle it!* makes the page's drawing jiggle; *Make it move!* sends anything you have picked up bouncing, spinning, zooming, dancing or growing across 12 pages.
- **Undo and redo** for every change to a movie, including binned pages.
- **A movie shelf** that saves by itself, and brings in the movie made with version 1.
- **Saving out** as a GIF (800×500), a video (1600×1000, where the browser can record one) or a PNG of one page.

## Screenshots

| Stickers, selection handles & **Make it move!** | Painted scenes (per page or every page) |
| :---: | :---: |
| ![Stickers tray with 7 picture sheets, Letters, editable selection handles, and Make it move! presets](docs/screenshots/stickers-and-move.png) | ![Scenes tray with 9 painted backgrounds applied across the flipbook](docs/screenshots/scenes.png) |

| Export as animated GIF, full-res video, or PNG |
| :---: |
| ![Save dialog offering Moving picture (GIF), Video, or Just this page (PNG)](docs/screenshots/save-dialog.png) |

## Getting started

Needs Node.js `^20.19.0` or `>=22.12.0`. The tests run TypeScript directly, which needs Node 22.18 or newer.

```sh
npm install
npm run dev        # Development server
npm test           # Unit tests
npm run typecheck  # Strict type-check
npm run build      # Type-check and build dist/index.html
npm run preview    # Look at the build
```

`dist/index.html` holds everything, fonts included. Open it straight from the disk or put it on any web host.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play or stop |
| `←` / `→` | Previous or next page |
| `Ctrl/Cmd+Z` | Undo |
| `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` | Redo |
| `Delete` or `Backspace` | Delete what is picked up |
| `Esc` | Put down what is picked up, or close a dialog |

## How it fits together

```text
src/
├── main.ts       Starts everything
├── config.ts     Sizes, colors and memory limits
├── state.ts      What is chosen and showing right now
├── events.ts     Announcements: the movie says what changed, the interface listens
├── movie/        Pages, undo history, playback, one-tap animation, the sample movie
├── drawing/      Pointer input, brushes, fills, shapes and what is painted on screen
├── marks/        What a page is made of: placing, redrawing and picking up
├── art/          Stickers and scenes, all drawn by code
├── storage/      The movie shelf (IndexedDB), autosave and version 1's movie
├── export/       GIF encoder (in a worker), video and PNG
├── ui/           The tray, strip, dialogs and buttons
└── styles/       Layout, colors and fonts
```

`movie/` and `drawing/` don't call the interface. They `emit` events such as `ink`, `pages` and `turn`, and `ui/` listens with `on`.

### Memory

One page is 6.4 MB uncompressed, so a long movie can't stay in memory whole. `movie/page.ts` keeps the 12 most recently used pages open and the rest as PNGs. `movie/history.ts` remembers only the rectangle each change touched, within one 64 MB budget for the whole movie. Both limits are in `config.ts`; [docs/PLAN.md](docs/PLAN.md) has the reasoning and the measurements.

### Drawing

A stroke is drawn on its own `Layer`, then goes onto the page once, with the brush's opacity, blend and paper texture. That keeps see-through paint even where a stroke crosses itself, and means only the touched area is repainted.

Two canvases are stacked on screen: the scene and ghost pages behind, the drawing in front. The scene is never part of the drawing, so the eraser can't rub it out.

### Marks

A page keeps two things: its finished picture, and `marks`, the list of everything drawn on it, bottom first. Playback, thumbnails and saving out only use the picture. The list is used when something is picked up: `marks/render.ts` draws the affected area again from the marks that touch it. A mark is a few numbers (a stroke's points, a sticker's name), not a picture, and is never changed in place, so copied pages and the undo history can share it.

The eraser adds a cut to each mark it touches, so a rubbed-out part moves with its mark. While something is dragged, `ui/lift.ts` shows it between two layers, so a drag costs the same however full the page is.

Drawings saved before marks existed open as one picture, which can be moved as a whole.

### GIF export

Pages go to a worker one at a time: first to count colors, then to be encoded. The palette is picked by median cut, steps between colors are hidden with an ordered dither, and pixels unchanged since the page before are left see-through to keep the file small.

## Adding things

Brushes, fills, shapes, stickers, scenes and moves are lists. Add an entry and it appears in the tray.

| To add | Edit |
| --- | --- |
| A brush | `BRUSHES` in `src/drawing/brushes.ts` |
| A fill | `FILLS` in `src/drawing/fills.ts` |
| A shape | `SHAPES` in `src/drawing/shapes.ts` |
| A sticker or sheet | `SHEETS` in `src/art/sticker-pictures.ts` |
| A scene | `SCENES` in `src/art/scenes.ts` |
| A kind of mark | `KINDS` in `src/marks/kinds.ts` |
| A move | `MOVES` in `src/movie/magic.ts` |
| A color | `COLORS` in `src/config.ts` |

## Built with

TypeScript 7 (strict), Vite 8 and `vite-plugin-singlefile`. Fonts are Baloo 2 and Nunito, bundled under the SIL Open Font License.
