import { EMPTY } from "./config.ts";
import type { Pixels } from "./types.ts";

export interface Sticker {
  name: string;
  width: number;
  height: number;
  pixels: Pixels;
}

/** Letters used in the drawings below. A dot is see-through. */
const INK: Record<string, number> = {
  K: 0x1d2b5a, W: 0xffffff, L: 0xc5d0e6, D: 0x8a94b0,
  R: 0xff5b4a, O: 0xff9f1c, Y: 0xffc93c, c: 0xffe9c9,
  G: 0x2fb86e, g: 0x1c8a50, B: 0x3a8dff, S: 0xa9ddfb,
  P: 0xa259ff, p: 0xff7eb6, N: 0x8b5a2b, n: 0xc98b4e,
};

function sticker(name: string, drawing: string): Sticker {
  const rows = drawing.trim().split(/\s+/);
  const width = rows[0].length;
  if (rows.some((row) => row.length !== width)) throw new Error(`Sticker "${name}" has uneven rows`);
  const pixels = Int32Array.from(rows.join(""), (letter) => INK[letter] ?? EMPTY);
  return { name, width, height: rows.length, pixels };
}

/** To add a sticker, draw it here with one letter per square. */
export const STICKERS: Sticker[] = [
  sticker("Star", `
    ......K......
    .....KYK.....
    .....KYK.....
    ....KYYYK....
    KKKKKYYYKKKKK
    KYYYYYYYYYYYK
    .KYYYKYKYYYK.
    ..KYYKYKYYK..
    ..KYYYYYYYK..
    .KYYYYYYYYYK.
    .KYYYKKKYYYK.
    KYYKK...KKYYK
    KKK.......KKK`),
  sticker("Heart", `
    ..KKK...KKK..
    .KRRRK.KRRRK.
    KRWWRRKRRRRRK
    KRWRRRRRRRRRK
    KRRRRRRRRRRRK
    KRRRRRRRRRRRK
    .KRRRRRRRRRK.
    ..KRRRRRRRK..
    ...KRRRRRK...
    ....KRRRK....
    .....KRK.....
    ......K......`),
  sticker("Dog", `
    ..KKKKKKKKK..
    .KcccccccccK.
    KNKcccccccKNK
    KNNcKcccKcNNK
    KNNcKcccKcNNK
    KNNcccccccNNK
    KNNccKKKccNNK
    .KKcccKcccKK.
    ..KcKKKKKcK..
    ..KccKpKccK..
    ...KcKpKcK...
    ....KKKKK....`),
  sticker("Cat", `
    KK.........KK
    KOK.......KOK
    KOpK.....KpOK
    KOOOKKKKKOOOK
    KOOOOOOOOOOOK
    KOOKOOOOOKOOK
    KOOKOOOOOKOOK
    KOOOOOpOOOOOK
    KOWWWKWKWWWOK
    KOWWWWKWWWWOK
    .KOWWWWWWWOK.
    ..KKKKKKKKK..`),
  sticker("Dinosaur", `
    .......KKKKKKK.
    ......KGGGGGGGK
    ......KGWKGGGGK
    ......KGGGGGGGK
    ......KGGGKKKK.
    K.....KGGGGGK..
    KK...KGGGKKK...
    KGK.KGGGGGK....
    KGGKGGGYGKGK...
    KGGGGGYYGKKK...
    .KGGGGYYGK.....
    ..KGGGGGK......
    ...KGKKGK......
    ...KGK.KGK.....
    ...KKK.KKK.....`),
  sticker("Rocket", `
    .....K.....
    ....KRK....
    ...KRRRK...
    ...KWWWK...
    ..KWWWWWK..
    ..KWKKKWK..
    ..KWKSKWK..
    ..KWKKKWK..
    ..KWWWWWK..
    .KRWWWWWRK.
    KRRWWWWWRRK
    KRKKWWWKKRK
    KK.KDDDK.KK`),
  sticker("Flower", `
    ....KKK....
    ...KpppK...
    .KKKpppKKK.
    KppKYYYKppK
    KpppYYYpppK
    KppKYYYKppK
    .KKKpppKKK.
    ...KpppK...
    ....KKK....
    .....g.gg..
    .gg..gggg..
    .ggg.ggg...
    ..gggg.....
    .....g.....`),
  sticker("Tree", `
    ...KKKKK...
    ..KGGGGGK..
    .KGGGGGGGK.
    KGGRGGGGGGK
    KGGGGGGRGGK
    KGGGGGGGGGK
    KgGGGRGGGgK
    .KggGGGggK.
    ..KKgggKK..
    ...KNNNK...
    ...KNNNK...
    ...KNNNK...
    ..KNNNNNK..
    ..KKKKKKK..`),
  sticker("Rainbow", `
    ....RRRRRRR....
    ..RROOOOOOORR..
    .ROOYYYYYYYOOR.
    .ROYYGGGGGYYOR.
    ROYGGBBBBBGGYOR
    ROYGBB...BBGYOR
    LLLLB.....BLLLL
    LWWWLL...LLWWWL
    LLLLLL...LLLLLL`),
  sticker("Sun", `
    ......Y......
    .Y....Y....Y.
    ..Y.......Y..
    ....OOOOO....
    ...OYYYYYO...
    ...OYKYKYO...
    YY.OYYYYYO.YY
    ...OKYYYKO...
    ...OYKKKYO...
    ....OOOOO....
    ..Y.......Y..
    .Y....Y....Y.
    ......Y......`),
  sticker("Pizza", `
    .KKKKKKKKKKK.
    KnnnnnnnnnnnK
    KNnnnnnnnnnNK
    .KYYYYYYYYYK.
    .KYRRYYYYYYK.
    ..KRRYYRRYK..
    ..KYYYYRRYK..
    ...KYYYYYK...
    ...KYRRYYK...
    ....KRRYK....
    ....KYYYK....
    .....KYK.....
    ......K......`),
  sticker("Fish", `
    ....KKKKK......
    ..KKBBBBBKK..KK
    .KBBBBBBBBBKKBK
    KBWKBBSBBBBBBBK
    KBKKBBBSBBBBBBK
    KBBBBBSBBBBBBBK
    .KBBBBBBBBBKKBK
    ..KKBBBBBKK..KK
    ....KKKKK......`),
];
