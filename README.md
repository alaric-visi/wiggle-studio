# Wiggle Studio

A zero-runtime-dependency, single-file flipbook animation studio built with TypeScript and the HTML5 Canvas 2D API. Draw multi-page animations with onion-skinning, play them back at adjustable frame rates, and export directly to looping animated GIFs or PNGs—entirely client-side with no network requests.

## Key Features

- **Drawing Engine**: Six tools—**Pencil**, **Rainbow** (HSL hue-cycling stroke), **Spray** (uniform disk particle scatter), **Fill** (alpha-aware scanline flood fill), **Stickers** (emoji stamps), and **Eraser** (`destination-out` compositing)—with 3 size presets (`Small`, `Medium`, `Big`), a 10-swatch crayon palette, and a native full-spectrum color picker.
- **High-Fidelity Input**: Unified mouse, touch, and stylus support via the Pointer Events API, using pointer capture and `getCoalescedEvents()` to preserve smooth curves on high-refresh-rate displays and styluses.
- **Flipbook Workflow**: Offscreen canvas per page (`800×500`), live onion-skinning ("Ghost" mode renders the previous frame at `0.22` alpha), page insertion, duplication, wiping, deletion, per-page undo history (up to 20 `ImageData` snapshots), and an interactive thumbnail strip (`160×100`).
- **Playback & Audio Feedback**: Looping playback at 3 speed presets (**Snail** 3 FPS, **Bunny** 6 FPS, **Rocket** 12 FPS) and optional procedural Web Audio API sound effects (`AudioContext` oscillator blips) with zero external audio assets.
- **Pure-TypeScript GIF89a & PNG Export**: Built-in GIF89a encoder with 15-bit RGB palette quantization and LZW compression (exports `640×400` looping GIFs), plus full-resolution `800×500` flattened PNG export.
- **Offline-First Persistence & Distribution**: Debounced (`400ms`) autosave to `localStorage` as PNG data URLs, a procedural 10-frame squash-and-stretch bouncing ball sample movie on first visit, and a single-file production bundle (`dist/index.html`) with inlined JS, CSS, and WOFF2 fonts.

---

## Architecture

### Module Layout

```text
index.html                  App shell, semantic toolbar/panel markup, inline SVG icons, dialogs
src/
├── main.ts                 Bootstrap sequence: load saved movie (or sample), wire UI & input
├── config.ts               Canvas/export dimensions, brush sizes, palette, stickers, limits
├── state.ts                Centralized mutable runtime state and active-frame accessor
├── types.ts                Core interfaces (Frame, Tool, SizeIndex, Point, RGB)
├── dom.ts                  Strict DOM query helpers and 2D context retrieval
├── frame.ts                Offscreen 800×500 Frame factory and white-background flattening
├── pages.ts                Page CRUD, navigation, per-frame undo stack, commit pipeline
├── playback.ts             Interval-driven frame loop, FPS switching, play/stop UI sync
├── storage.ts              Debounced localStorage serialization & async PNG data URL reload
├── sample-movie.ts         Procedural 10-frame bouncing ball animation for first-time visits
├── sound.ts                Lazy Web Audio API oscillator synthesizer (blip)
├── drawing/
│   ├── pointer.ts          Pointer capture, coalesced event loop, tool dispatch
│   ├── brushes.ts          Pencil, rainbow, eraser, spray, and emoji stamp renderers
│   └── flood-fill.ts       Iterative scanline flood fill with white-paper alpha compositing
├── export/
│   ├── gif.ts              GIF89a binary encoder, 5-5-5 RGB quantization, cached palette lookup
│   ├── lzw.ts              Variable-width (9–12 bit) LZW encoder with 255-byte sub-blocking
│   └── download.ts         Blob object URL download trigger and YYYY-MM-DD filename stamper
├── ui/
│   ├── paper.ts            Display canvas compositor (white bg + onion skin + frame), ResizeObserver
│   ├── strip.ts            Thumbnail strip builder, incremental redraws, auto-scroll, button states
│   ├── tools.ts            Tool/size/swatch/sticker palette wiring and cursor switching
│   ├── controls.ts         Top bar buttons, page action buttons, global keyboard shortcuts
│   ├── save-dialog.ts      GIF/PNG export modal and non-blocking UI status feedback
│   ├── new-dialog.ts       Confirmation modal for clearing the current project
│   └── badge.ts            Transient stage status pill ("Playing…", "Saved!")
├── styles/
│   ├── main.css            Responsive layout and CSS custom properties
│   └── fonts.css           @font-face declarations for bundled WOFF2 Latin subsets
└── assets/fonts/           Baloo 2 (800) and Nunito (600, 800) WOFF2 files (SIL OFL)
```

### Rendering & Compositing Pipeline

Each flipbook page is backed by its own offscreen `HTMLCanvasElement` (`800×500`) created with `{ willReadFrequently: true }` to optimize `getImageData` / `putImageData` calls for undo snapshots and flood fills. Frames retain transparent pixels so the eraser (`globalCompositeOperation = "destination-out"`) reveals the paper beneath cleanly.

The visible `#paper` canvas composites up to three layers on every `render()`:
1. Solid `#FFFFFF` paper background.
2. Previous frame (`frames[current - 1]`) at `ONION_ALPHA = 0.22` when Ghost mode is enabled, playback is stopped, and `current > 0`.
3. Current frame (`frames[current]`) at full opacity.

A `ResizeObserver` on `#stage` scales `#paper`'s CSS dimensions while preserving the `8:5` aspect ratio (`800×500`). Pointer coordinates are mapped back to canvas space while accounting for `#paper`'s `4px` CSS border (`PAPER_BORDER`).

### Drawing & Flood Fill Internals

- **Strokes (`brushes.ts`)**: `strokeSegment()` draws round-capped segments between consecutive pointer samples. Rainbow mode advances an HSL hue counter by `+5°` per segment (`hsl(hue 95% 55%)`) at `1.6×` the active line width. Spray mode samples `radius * 1.2` points per event using polar coordinates with `distance = sqrt(random()) * radius` for uniform density across the disk.
- **Scanline Flood Fill (`flood-fill.ts`)**: Operates in place on `ImageData`. Before comparing colors, each pixel is alpha-composited against white paper (`channel * alpha + 255 * (1 - alpha)`) so semi-transparent anti-aliased edges and empty canvas regions behave consistently with what is rendered on screen. Matching uses Manhattan RGB distance (`|Δr| + |Δg| + |Δb| <= 90`) with an iterative scanline stack and a `Uint8Array` visited bitmap to avoid recursion limits.

### GIF89a Encoder (`export/gif.ts`, `export/lzw.ts`)

Exporting a movie flattens each frame onto a solid white `640×400` canvas and encodes it with a custom zero-dependency GIF89a pipeline:

1. **Global Palette Quantization**: Pixels across all frames are bucketed into a 15-bit RGB space (5 bits per channel: `(r >> 3) << 10 | (g >> 3) << 5 | (b >> 3)`). The top 256 most frequent buckets are averaged to produce a shared 256-color global color table.
2. **Cached Nearest-Color Mapping**: Mapping each pixel to its closest palette entry uses squared Euclidean distance in RGB space, memoized in a 32,768-entry `Int16Array` keyed by the 15-bit packed color so each distinct quantized color is searched at most once.
3. **Stream Assembly**: Writes the `GIF89a` header, 256-entry Global Color Table, `NETSCAPE2.0` Application Extension (loop count `0` = infinite), and for each frame a Graphic Control Extension (`delay = Math.round(100 / fps)` centiseconds), Image Descriptor, and LZW-compressed index stream.
4. **LZW Compression**: Starts at `MIN_CODE_SIZE = 8` (9-bit codes, `CLEAR = 256`, `END = 257`), grows dynamically up to 12 bits (`MAX_CODES = 4096`), resets the dictionary with a `CLEAR` code upon saturation, and packs the bitstream into standard ≤255-byte GIF sub-blocks terminated by `0x00`.

### Persistence

`storage.ts` debounces saves by `400ms` after any edit, page mutation, or speed change, serializing `{ fps, frames }` (where `frames` is an array of PNG data URLs) under the `localStorage` key `wiggle-studio`. Storage quota or privacy errors are caught gracefully so drawing is never interrupted. All data stays local to the browser.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Stop animation |
| `←` / `→` | Step to previous / next page |
| `Ctrl+Z` / `Cmd+Z` | Undo last stroke or fill on current page |
| `Esc` | Close active modal dialog |

---

## Getting Started

### Prerequisites

- **Node.js**: `^20.19.0` or `>=22.12.0`

### Installation & Commands

```sh
npm install
npm run dev        # Start Vite dev server with HMR
npm run typecheck  # Run strict TypeScript type-checking (tsc --noEmit)
npm run build      # Type-check and build single-file dist/index.html
npm run preview    # Locally preview the production bundle
```

### Single-File Build Output

`vite.config.ts` uses `vite-plugin-singlefile` with `base: "./"` to emit a standalone `dist/index.html` containing all JavaScript, CSS, and WOFF2 fonts. It can be opened directly from the filesystem (`file://`) or deployed to any static host with zero server configuration.

---

## Customization

- **Canvas dimensions, brush sizes, undo limit, colors, and stickers**: Edit constants in [`src/config.ts`](src/config.ts).
- **Theme, typography, and layout**: Adjust CSS custom properties at the top of [`src/styles/main.css`](src/styles/main.css).

## Tech Stack

- **Language**: TypeScript 7 (strict mode, `ES2022`, `verbatimModuleSyntax`)
- **Build Tool**: Vite 8 + `vite-plugin-singlefile`
- **Runtime Dependencies**: None (pure browser APIs: Canvas 2D, Pointer Events, Web Audio, ResizeObserver, `localStorage`)
- **Fonts**: Baloo 2 & Nunito (bundled locally as Latin WOFF2 subsets under the SIL Open Font License)
