import { makeCanvas } from "../dom.ts";
import { noiseTile, seeded } from "../random.ts";

// Small seamless tiles that give brushes their feel. They line up with the paper,
// so a texture looks like part of the paper and never shimmers along a stroke.

const SIZE = 512;

/** Turn a formula for one pixel into a repeating pattern. It gives [brightness 0-255, opacity 0-1]. */
function tile(pixel: (i: number) => readonly [brightness: number, opacity: number]): CanvasPattern {
  const ctx = makeCanvas(SIZE, SIZE);
  const image = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const [brightness, opacity] = pixel(i);
    image.data.fill(brightness, i * 4, i * 4 + 3);
    image.data[i * 4 + 3] = opacity * 255;
  }
  ctx.putImageData(image, 0, 0);
  return ctx.createPattern(ctx.canvas, "repeat")!;
}

/** Holes where the paper shows through. `most` is how clear the deepest hole gets. */
function holes(cells: [number, number], start: number, contrast: number, most: number, seed: number): CanvasPattern {
  const random = seeded(seed);
  const fine = noiseTile(SIZE, cells[0], random);
  const coarse = noiseTile(SIZE, cells[1], random);
  // The same noise at an odd offset breaks up its grid, which would otherwise show as little squares.
  const shifted = (i: number): number => fine[(i * 7 + SIZE * 131) % (SIZE * SIZE)];
  return tile((i) => {
    const n = fine[i] * 0.4 + shifted(i) * 0.18 + coarse[i] * 0.22 + random() * 0.2;
    return [0, Math.max(0, Math.min(most, (n - start) * contrast))];
  });
}

/** Light and dark patches, so a colour isn't perfectly even. */
function patches(cells: number, strength: number, seed: number): CanvasPattern {
  const random = seeded(seed);
  const large = noiseTile(SIZE, cells, random);
  const small = noiseTile(SIZE, cells * 4, random);
  return tile((i) => {
    const n = large[i] * 0.6 + small[i] * 0.4 - 0.5;
    return [n > 0 ? 255 : 0, Math.min(1, Math.abs(n) * strength)];
  });
}

const MAKERS = {
  // Never fully clear, so a crayon outline still holds paint in when filled.
  crayonHoles: () => holes([200, 44], 0.5, 3.2, 0.58, 1),
  pencilHoles: () => holes([256, 90], 0.45, 2.6, 0.6, 2),
  waterHoles: () => holes([24, 9], 0.4, 1.3, 0.45, 3),
  waxTone: () => patches(34, 0.32, 4),
  washTone: () => patches(7, 0.3, 6),
  paperTone: () => patches(120, 0.07, 5),
};

export type Texture = keyof typeof MAKERS;

const made = new Map<Texture, CanvasPattern>();

export function texture(name: Texture): CanvasPattern {
  let pattern = made.get(name);
  if (!pattern) made.set(name, (pattern = MAKERS[name]()));
  return pattern;
}
