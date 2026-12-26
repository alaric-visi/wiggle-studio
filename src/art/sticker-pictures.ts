import { box, cheeks, eye, FLAT, INK, mirrored, oval, path, ring, shine, smile } from "./sticker-kit.ts";

const STAR = "M50 7l12.6 26.6 29.2 3.8-21.4 20.2 5.4 29L50 72.4 24.2 86.6l5.4-29L8.2 37.4l29.2-3.8z";
const HEART = "M50 90C22 70 6 54 8 32 10 12 38 6 50 28 62 6 90 12 92 32 94 54 78 70 50 90z";
const seeds = (points: [number, number][], color: string, turn = 0): string =>
  points.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2.3" transform="rotate(${turn} ${x} ${y})" fill="${color}" ${FLAT}/>`).join("");
const whisker = (side: number): string => path(`M${50 + side * 18} 60l${side * 20}-4M${50 + side * 18} 65l${side * 20} 2`, "none", 'stroke-width="1.6"');

interface StickerSheet {
  label: string;
  /** The sticker shown on the sheet's tab. */
  icon: string;
  stickers: Record<string, string>;
}

/** Every sticker, by sheet. Add one here and it appears in the tray. */
export const SHEETS = {
  animals: {
    label: "Animals",
    icon: "cat",
    stickers: {
      dog:
        mirrored(path("M27 26C10 20 4 42 11 58c4 9 14 6 17-6z", "brown")) +
        oval(50, 50, 32, 33, "tan") + path("M50 17c-14 0-26 9-30 24 8 6 20 4 24-6 3-8 4-14 6-18z", "brown", 'opacity=".75" stroke="none"') +
        oval(50, 64, 17, 14, "white") + oval(50, 56, 6.5, 4.8, "dark") + shine(48, 54.5, 2, 1) +
        path("M50 61v5M41 66q4.5 6 9 0q4.5 6 9 0") + path("M46 70q4 13 8 0z", "pink", 'stroke-width="1.8"') +
        eye(37, 45, 4.8) + eye(63, 45, 4.8) + cheeks(29, 71, 58),
      cat:
        path("M20 48L17 12l22 13zM80 48l3-36-22 13z", "orange") + path("M23 34l-1-13 11 7zM77 34l1-13-11 7z", "pink", FLAT) +
        oval(50, 54, 35, 31, "orange") + path("M50 24v12M41 26l2 9M59 26l-2 9M16 50l9 2M17 58l8-1M84 50l-9 2M83 58l-8-1", "none", 'stroke="#C4600A" stroke-width="3"') +
        oval(50, 65, 13, 9, "white", FLAT) + path("M46 59h8l-4 5z", "pink") + path("M50 64v3M43 67q3.5 5 7 0q3.5 5 7 0") +
        eye(35, 51, 5) + eye(65, 51, 5) + whisker(-1) + whisker(1) + cheeks(27, 73, 63),
      bunny:
        mirrored(path("M42 40C30 34 22 10 31 6s18 18 17 32z", "white") + path("M40 34c-7-6-10-19-7-22s9 10 10 21z", "pink", FLAT)) +
        oval(50, 60, 32, 30, "white") + eye(38, 55, 4.8) + eye(62, 55, 4.8) + path("M46 64h8l-4 4.5z", "pink") +
        path("M50 68.5v3M42 72q4 4.5 8 0q4 4.5 8 0") + box(46, 74.5, 8, 7, 1.5, "#fff", 'stroke-width="1.8"') + path("M50 75v6", "none", 'stroke-width="1.4"') + cheeks(29, 71, 67, 5),
      dino:
        path("M66 86c18-2 28-12 31-28-8 8-16 9-24 7z", "green") + path("M20 26l6-10 7 8 8-9 6 11 9-6 2 12 10-2 0 12 9 2-5 11", "orange") +
        path("M14 36c0-14 16-18 28-14 14 4 16 16 18 24 14 4 20 16 16 32-1 6-3 10-6 10H60l-1-9H45l-1 9H32c-3-10 0-20 5-26-14 2-23-8-23-26z", "green") +
        path("M44 60c-4 8-4 14 0 19h14c4-8 0-18-6-22z", "lime", FLAT) + eye(31, 33, 4.6) + path("M17 45q10 7 22 1") + path("M22 47.5l2 4 3-3zM29 48.5l2.5 3.5 2.5-4z", "#fff", 'stroke-width="1.4"') +
        oval(18.5, 36, 1, 1.5, INK, FLAT) + path("M36 62q-7 1-8 7M38 67q-4 2-4 6") + oval(64, 56, 3.5, 3, "#16804C", 'stroke="none" opacity=".5"') + oval(68, 66, 4, 3.5, "#16804C", 'stroke="none" opacity=".5"') + cheeks(38, 38, 42, 3.5),
      fish:
        path("M70 50L95 28c-4 14-4 30 0 44z", "orange") + path("M40 28C46 10 62 12 66 30zM42 72c4 14 16 14 20 2z", "orange") +
        path("M6 50C14 28 34 22 50 24s26 14 28 26c-2 12-12 24-28 26S14 72 6 50z", "blue") +
        path("M40 25c8 14 8 36 0 50M58 27c7 13 7 33 0 46", "none", 'stroke="#fff" stroke-width="5" opacity=".75"') + oval(24, 45, 8, 8.5, "#fff") + eye(23, 46, 4.5) +
        path("M10 58q8 5 13 0") + path("M42 50c8-6 14-4 16 0-2 6-10 6-16 0z", "yellow") + shine(34, 32, 9, 3, -14),
      butterfly:
        mirrored(path("M48 46C40 14 8 6 6 26s18 30 42 26z", "purple") + path("M48 54C28 52 14 62 18 78s26 10 30-18z", "pink") + oval(24, 28, 7, 7, "yellow") + oval(29, 70, 5, 5, "sky") + oval(37, 40, 3, 3, "#fff", FLAT)) +
        path("M48 26C44 14 38 10 32 11M52 26c4-12 10-16 16-15") + oval(32, 11, 2, 2, INK) + oval(68, 11, 2, 2, INK) +
        box(45, 28, 10, 48, 5, "dark") + oval(50, 28, 7.5, 7.5, "dark") + oval(47, 27, 1.8, 2.2, "#fff", FLAT) + oval(53, 27, 1.8, 2.2, "#fff", FLAT) + path("M47 32q3 2 6 0", "none", 'stroke="#fff" stroke-width="1.3"'),
      owl:
        path("M24 26L20 8l16 10h28L80 8l-4 18c8 12 10 30 4 44-5 14-16 22-30 22s-25-8-30-22c-6-14-4-32 4-44z", "brown") + path("M32 58c4-8 32-8 36 0 4 12-4 28-18 28S28 70 32 58z", "tan", FLAT) +
        path("M38 66q4 4 8 0q4 4 8 0q4 4 8 0M42 74q4 4 8 0q4 4 8 0", "none", 'stroke="#A0673C"') + mirrored(path("M20 44c-10 10-8 28 2 34 4-10 4-24-2-34z", "brown") + oval(36, 38, 14.5, 14.5, "white") + eye(38, 39, 6.5) + path("M40 92v-4M35 92l1-4", "none", 'stroke="#EE9A12" stroke-width="3"')) +
        path("M45 48h10l-5 9z", "orange"),
      ladybug:
        path("M36 22C32 10 26 8 20 10M64 22c4-12 10-14 16-12M16 48L6 42M15 62L4 64M22 76l-8 8M84 48l10-6M85 62l11 2M78 76l8 8") + oval(50, 28, 20, 16, "dark") +
        oval(50, 58, 36, 34, "red") + path("M50 25v67") + mirrored(oval(34, 48, 6.5, 7, INK, FLAT) + oval(28, 68, 5.5, 6, INK, FLAT) + oval(42, 76, 5, 5.5, INK, FLAT) + oval(41, 21, 5, 5.5, "#fff") + eye(42, 22, 2.6)) + shine(30, 38, 8, 3.5, -40),
      turtle:
        path("M20 66c-10 0-14 8-10 14s14 2 18-4zM72 70c0 10 4 16 12 14s4-14-2-18z", "lime") + path("M70 56c2-16 8-24 17-22 9 3 10 16 4 22s-14 8-20 8z", "lime") +
        path("M10 66C8 38 26 20 46 20s36 18 32 46c-20 8-48 8-68 0z", "green") + path("M32 30l24 0 8 16-8 16H32l-8-16zM32 30l-8-6M56 30l10-4M64 46h13M56 62l6 8M32 62l-6 8M24 46H12", "none", 'stroke="#16804C" stroke-width="3"') +
        shine(34, 27, 9, 3, -18) + eye(85, 45, 3.6) + path("M84 55q5 1 8-3") + path("M8 66q36 12 72 0", "none", 'stroke="#FFC93C" stroke-width="4"'),
    },
  },
  faces: {
    label: "Faces",
    icon: "googly",
    stickers: {
      googly: oval(29, 50, 24, 24, "white") + oval(71, 50, 24, 24, "white") + oval(35, 56, 11, 11, INK, FLAT) + oval(65, 44, 11, 11, INK, FLAT) + shine(31, 51, 4, 3) + shine(61, 39, 4, 3),
      sleepy: mirrored(path("M8 48q20 22 38 0") + path("M12 53l-6 6M21 59l-3 8M32 60l1 8M42 54l5 6")) + cheeks(20, 80, 74, 8),
      sparkle: mirrored(oval(28, 50, 21, 26, "white") + oval(30, 53, 15, 19, "purple") + oval(31, 56, 9, 12, INK, FLAT) + oval(24, 43, 6, 7, "#fff", FLAT) + oval(37, 64, 3, 3.5, "#fff", FLAT) + path("M10 32L3 25M16 26l-4-9M25 22l-1-9", "none", 'stroke-width="3"')),
      grin: path("M8 34c26 8 58 8 84 0 4 30-16 50-42 50S4 64 8 34z", "#8E1F36", 'stroke-width="3"') + path("M10 35c26 8 54 8 80 0l-1 13c-24 7-54 7-78 0z", "#fff") + path("M28 40v12M42 41v13M58 41v13M72 40v12", "none", 'stroke="#C3D1E8"') + path("M24 72c12-14 40-14 52 0-14 14-38 14-52 0z", "pink"),
      monster: path("M6 30c28 10 60 10 88 0 2 34-16 48-44 48S4 64 6 30z", "#5A2A8A", 'stroke-width="3"') + path("M14 33l7 17 9-14zM34 38l8 18 9-17zM55 39l8 17 9-19zM76 36l5 13 6-16zM28 74l6-14 8 17zM54 78l7-15 7 13z", "white"),
      mustache: path("M50 44C38 28 22 36 18 50c-4 8-10 8-15 4 2 18 34 24 47 4 13 20 45 14 47-4-5 4-11 4-15-4-4-14-20-22-32-6z", "brown") + path("M22 58q12 6 24-6M78 58q-12 6-24-6", "none", 'stroke="#673B1C" stroke-width="1.8"'),
      crown: path("M10 82L6 28l24 22L50 14l20 36 24-22-4 54z", "yellow") + box(10, 72, 80, 14, 4, "orange") + oval(50, 79, 5, 5, "red") + oval(28, 79, 4, 4, "sky") + oval(72, 79, 4, 4, "green") + oval(6, 26, 5, 5, "red") + oval(50, 12, 6, 6, "sky") + oval(94, 26, 5, 5, "red") + shine(28, 60, 3, 8, 10),
      party: path("M50 10L80 82c-18 10-42 10-60 0z", "blue") + path("M41 32l22 9M33 51l38 14M25 71l32 15", "none", 'stroke="#FFC93C" stroke-width="7"') + path("M50 10L80 82c-18 10-42 10-60 0z") + ring(9, 50, 11, path("M50 11V1", "none", 'stroke="#FF5B4A" stroke-width="4"')) + oval(50, 11, 4, 4, "yellow"),
      glasses: path("M44 46q6-7 12 0M8 42L2 34M92 42l6-8", "none", 'stroke-width="5"') + mirrored(oval(26, 50, 20, 20, "pink", 'stroke-width="3"') + oval(26, 50, 13, 13, "dark") + shine(21, 44, 5, 2.5)),
    },
  },
  space: {
    label: "Space",
    icon: "rocket",
    stickers: {
      rocket: path("M38 74c-4 10 4 16 12 24 8-8 16-14 12-24z", "orange") + path("M44 75c-2 7 2 11 6 15 4-4 8-8 6-15z", "yellow", FLAT) + mirrored(path("M31 50C18 56 14 68 16 82l18-10z", "red")) + path("M50 3c18 14 24 38 16 73H34C26 41 32 17 50 3z", "white") + path("M50 3c8 6 13 14 16 23H34C37 17 42 9 50 3z", "red") + oval(50, 43, 11, 11, "gray") + oval(50, 43, 7.5, 7.5, "blue") + shine(47, 40, 3, 1.8) + path("M34 66h32", "none", 'stroke="#FF5B4A" stroke-width="4"') + box(46, 58, 8, 24, 4, "red"),
      star: path(STAR, "yellow") + eye(41, 47, 4) + eye(59, 47, 4) + smile(50, 55, 5) + cheeks(34, 66, 55) + shine(41, 29, 7, 3, -62),
      planet: path("M16 66C4 78 0 88 8 90c14 2 72-42 86-66 6-12-4-14-20-4", "orange") + oval(50, 50, 31, 31, "purple") + path("M22 40q28 12 54-4M20 56q30 12 60-6M28 71q22 6 44-6", "none", 'stroke="#D9BAFF" stroke-width="4" opacity=".7"') + path("M16 66c14 2 50-18 66-40l8 2C76 54 32 84 10 82z", "orange") + path("M15 74c20-4 50-24 68-44", "none", 'stroke="#FFF3A6" stroke-width="2.5"') + shine(36, 32, 8, 4),
      moon: path("M64 8C30 4 8 28 10 54s26 42 50 38c14-2 24-10 30-20-26 6-46-8-48-30C41 26 50 14 64 8z", "yellow") + oval(24, 42, 5, 5, "#EE9A12", 'stroke="none" opacity=".5"') + oval(30, 74, 6, 5, "#EE9A12", 'stroke="none" opacity=".5"') + oval(56, 84, 4, 3, "#EE9A12", 'stroke="none" opacity=".5"') + path("M22 56q4 4 8 0M30 65q5 3 8-2") + path("M76 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z", "white"),
      alien: path("M38 20L30 6M62 20l8-14") + oval(30, 6, 4, 4, "pink") + oval(70, 6, 4, 4, "pink") + path("M32 70c-14 4-16 14-14 24h64c2-10 0-20-14-24z", "blue") + path("M50 14c26 0 36 18 32 36-3 16-18 30-32 30S21 66 18 50c-4-18 6-36 32-36z", "lime") + path("M28 40c10-2 18 6 18 16-10 2-18-6-18-16zM72 40c-10-2-18 6-18 16 10 2 18-6 18-16z", INK) + shine(35, 46, 3, 2) + shine(62, 47, 3, 2) + smile(50, 67, 6) + shine(36, 25, 9, 4),
      ufo: path("M30 62L14 96h72L70 62z", "#FFF3A6", 'stroke="none" opacity=".75"') + path("M28 46c0-34 44-34 44 0z", "sky") + oval(50, 40, 9, 10, "lime") + eye(46.5, 38, 2.3) + eye(53.5, 38, 2.3) + smile(50, 44, 3) + shine(36, 32, 3, 7, 24) + path("M4 56c4-12 88-12 92 0 0 14-92 14-92 0z", "gray") + oval(20, 58, 4, 4, "red") + oval(40, 61, 4, 4, "yellow") + oval(60, 61, 4, 4, "green") + oval(80, 58, 4, 4, "pink"),
      comet: path("M40 56L96 6 60 34 82 6 46 32 60 10 28 42z", "orange") + path("M42 54L82 18 56 38z", "yellow", FLAT) + oval(32, 66, 25, 25, "blue") + oval(24, 74, 5, 5, "#1C57C9", 'stroke="none" opacity=".5"') + oval(44, 78, 4, 4, "#1C57C9", 'stroke="none" opacity=".5"') + eye(27, 62, 3.6) + eye(41, 60, 3.6) + smile(35, 68, 5) + shine(22, 52, 6, 3),
      robot: path("M50 16V6") + oval(50, 5, 4, 4, "red") + box(10, 32, 10, 18, 4, "red") + box(80, 32, 10, 18, 4, "red") + box(18, 16, 64, 46, 10, "gray") + box(26, 26, 48, 22, 8, "dark") + oval(38, 37, 6, 6, "sky") + oval(62, 37, 6, 6, "sky") + path("M40 54h20", "none", 'stroke-width="3"') + path("M44 52v4M50 52v4M56 52v4", "none", 'stroke-width="1.5"') + box(28, 66, 44, 28, 7, "blue") + oval(42, 80, 5, 5, "yellow") + box(54, 74, 12, 4, 2, "red") + box(54, 82, 12, 4, 2, "lime") + shine(32, 21, 9, 2, 0),
      sparkles: path("M42 14l9 27 27 9-27 9-9 27-9-27-27-9 27-9z", "yellow") + path("M80 8l4 12 12 4-12 4-4 12-4-12-12-4 12-4z", "sky") + path("M82 66l3 9 9 3-9 3-3 9-3-9-9-3 9-3z", "pink"),
    },
  },
  magic: {
    label: "Magic",
    icon: "unicorn",
    stickers: {
      unicorn:
        path("M62 30C84 28 96 48 92 74c-8 0-12-6-14-14 0 12-4 22-12 28-2-20-6-36-14-48z", "pink") + path("M66 36c12 4 18 14 18 26M62 44c8 8 10 18 8 30", "none", 'stroke="#9B5CFF" stroke-width="4"') +
        path("M42 28L30 2 52 20z", "yellow") + path("M35 13l8-1M39 21l9-3", "none", 'stroke-width="1.6"') + path("M54 24L62 8l8 20z", "white") + path("M60 21l2-6 4 9z", "pink", FLAT) +
        path("M38 28C48 18 68 20 72 36c4 14-2 30-4 52-10 8-26 8-34 0 2-8 2-12 0-18-10 4-22-2-24-12C8 48 26 42 38 28z", "white") + path("M42 26c4-10 20-12 26-2-6 8-14 12-24 12-2-4-3-7-2-10z", "purple") +
        eye(44, 46, 4.6) + oval(18, 54, 1.6, 2, INK, FLAT) + path("M18 63q6 3 11-1") + cheeks(38, 38, 58, 4.5),
      ghost: path("M14 92C16 60 10 8 50 8s34 52 36 84c-6 4-10-4-15-4s-7 6-12 6-6-6-10-6-6 6-11 6-8-6-13-6-6 8-11 4z", "white") + oval(38, 40, 6, 8, INK, FLAT) + oval(62, 40, 6, 8, INK, FLAT) + oval(36, 37, 2, 2.6, "#fff", FLAT) + oval(60, 37, 2, 2.6, "#fff", FLAT) + path("M42 56c4-4 12-4 16 0 0 10-16 10-16 0z", "#8E1F36") + cheeks(28, 72, 52, 5),
      pumpkin: path("M48 26c-2-8 0-16 8-20l6 6c-6 2-6 8-4 14z", "green") + path("M50 28C32 14 6 26 6 56s24 42 44 34c20 8 44-4 44-34S68 14 50 28z", "orange") + path("M34 24c-14 16-14 52 0 66M66 24c14 16 14 52 0 66M50 28v62", "none", 'stroke="#DB6F00" stroke-width="3"') + path("M26 52l7-14 9 12zM74 52l-7-14-9 12z", INK) + path("M22 62c18 8 38 8 56 0-4 18-16 22-28 22S26 80 22 62z", INK) + path("M36 67v7h7v-6zM58 68v7h7v-8z", "orange", FLAT),
      dragon:
        path("M58 50C70 20 88 16 96 22c-4 4-4 10-2 16-8-2-12 2-14 10-6-2-10 2-10 10z", "orange") + path("M70 88c18 4 26-8 20-24l8-2-12-12-8 14 6 1c2 8-4 12-12 8z", "purple") +
        path("M24 20l2-14 8 10 8-10 4 14", "yellow") + path("M30 14c18-4 30 8 28 24 14 6 22 20 18 40-4 14-36 16-44 4-6-10-2-20 2-28-14 4-28-2-28-14 0-14 10-23 24-26z", "purple") +
        path("M42 58c-6 10-6 22 0 28 8 2 14 0 18-2 2-12-6-24-18-26z", "tan") + path("M42 66h14M40 74h20", "none", 'stroke="#CB8F52" stroke-width="2"') + eye(36, 30, 4.6) + oval(13, 38, 1.4, 1.8, INK, FLAT) + path("M14 47q10 6 22 0") + cheeks(40, 40, 41, 4),
      wizard: path("M22 74C34 50 38 26 58 4c4 8 4 12 14 18-8 0-10 2-12 6 6 14 12 30 18 46z", "blue") + path("M4 78c0-10 30-12 46-12s46 2 46 12-30 14-46 14S4 88 4 78z", "blue") + path("M25 68c14 6 36 6 50 0l4 9c-18 8-40 8-58 0z", "yellow") + path("M48 30l2.4 5 5.6.8-4 4 1 5.4-5-2.6-5 2.6 1-5.4-4-4 5.6-.8z", "yellow", 'stroke-width="1.5"') + oval(42, 56, 3, 3, "yellow", 'stroke-width="1.5"') + oval(60, 52, 2.5, 2.5, "yellow", 'stroke-width="1.5"'),
      wand: path("M12 92L58 42", "none", 'stroke-width="11"') + path("M12 92L58 42", "none", 'stroke="#9B5CFF" stroke-width="6.5"') + path("M66 6l8.5 18 19.5 2.5-14.5 13.5 3.8 19.5L66 50l-17.3 9.5 3.8-19.5L38 26.5 57.5 24z", "yellow") + shine(62, 21, 5, 2.5, -62) + path("M22 24l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z", "pink") + path("M82 72l2 5 5 2-5 2-2 5-2-5-5-2 5-2z", "sky"),
      potion: path("M40 14h20v24c22 8 30 26 22 42-6 14-18 16-32 16s-26-2-32-16c-8-16 0-34 22-42z", "sky") + path("M17 60c12-6 22 6 34 0s22-4 32 0c2 8 1 15-1 20-6 14-18 16-32 16s-26-2-32-16c-2-5-3-12-1-20z", "purple") + oval(36, 74, 5, 5, "#D9BAFF", FLAT) + oval(58, 82, 6.5, 6.5, "#D9BAFF", FLAT) + oval(66, 68, 3.5, 3.5, "#D9BAFF", FLAT) + box(37, 4, 26, 12, 4, "tan") + shine(30, 56, 3, 9, 28),
      gem: path("M24 16h52l20 24-46 52L4 40z", "sky") + path("M24 16l12 24h28l12-24-26 0zM36 40l14 52 14-52z", "blue", 'opacity=".45"') + path("M4 40h92M24 16l12 24 14-24 14 24 12-24M36 40l14 52 14-52") + shine(26, 30, 6, 2.5, -50, 0.9),
      bat: path("M50 40C40 24 22 18 2 24c8 8 8 14 6 24 8-4 14-2 18 6 6-4 10-2 14 4h20c4-6 8-8 14-4 4-8 10-10 18-6-2-10-2-16 6-24-20-6-38 0-48 16z", "purple") + path("M36 36L32 18l14 10h8l14-10-4 18c6 8 6 22-2 30-6 6-18 6-24 0-8-8-8-22-2-30z", "dark") + oval(43, 44, 5.5, 6, "#fff", FLAT) + oval(57, 44, 5.5, 6, "#fff", FLAT) + eye(44, 45, 3) + eye(56, 45, 3) + smile(50, 56, 5) + path("M46 58l1.5 5 2-4.5zM54 58l-1.5 5-2-4.5z", "#fff", FLAT),
    },
  },
  nature: {
    label: "Nature",
    icon: "flower",
    stickers: {
      sun: ring(12, 50, 50, path("M50 3l7 16H43z", "orange")) + oval(50, 50, 30, 30, "yellow") + eye(40, 46, 4) + eye(60, 46, 4) + smile(50, 56, 8) + cheeks(31, 69, 56, 5) + shine(38, 31, 9, 4),
      cloud: path("M24 80C4 80 0 56 18 50c-4-20 18-32 32-20 12-14 36-4 34 16 18 4 14 34-6 34z", "white") + eye(40, 56, 3.8) + eye(60, 56, 3.8) + smile(50, 63, 5) + cheeks(31, 69, 65, 5) + shine(34, 40, 9, 4, -24, 0.9),
      rainbow: ["#FF5B4A", "#FF9F1C", "#FFC93C", "#2FB86E", "#3A8DFF", "#9B5CFF"].map((c, i) => path(`M${12 + i * 5.5} 72a${38 - i * 5.5} ${40 - i * 5.5} 0 0 1 ${76 - i * 11} 0`, "none", `stroke="${c}" stroke-width="6" stroke-linecap="butt"`)).join("") + path("M9 72a41 43.5 0 0 1 82 0M42 72a8 10 0 0 1 16 0") + path("M8 86C-4 84 0 68 12 70c4-10 18-8 20 2 12 0 12 14 0 14zM92 86c12-2 8-18-4-16-4-10-18-8-20 2-12 0-12 14 0 14z", "white"),
      flower: path("M50 56c4 14 2 28-2 40", "none", 'stroke="#16804C" stroke-width="6"') + path("M50 82c4-14 18-18 28-14-4 12-16 18-28 14zM48 88c-4-12-16-14-26-10 4 10 16 14 26 10z", "green") + ring(6, 50, 38, oval(50, 18, 11, 15, "pink")) + oval(50, 38, 13, 13, "yellow") + eye(45.5, 36, 2.2) + eye(54.5, 36, 2.2) + smile(50, 41, 3.5),
      tree: path("M42 96c4-12 4-26 2-36h12c-2 10-2 24 2 36z", "brown") + path("M28 70C8 72 2 52 16 44 8 26 26 12 40 18c8-16 34-12 36 6 18 2 22 24 10 32 2 14-16 20-26 12-8 8-24 8-32 2z", "green") + shine(32, 28, 9, 5) + oval(30, 48, 5, 5, "red") + oval(58, 34, 5, 5, "red") + oval(72, 54, 5, 5, "red") + oval(48, 60, 5, 5, "red"),
      mushroom: path("M36 54c2 12 0 24-6 34 10 8 30 8 40 0-6-10-8-22-6-34z", "white") + path("M4 54C6 24 26 8 50 8s44 16 46 46c-26 12-66 12-92 0z", "red") + oval(30, 34, 8, 7, "#fff") + oval(56, 22, 7, 5.5, "#fff") + oval(74, 42, 7, 6, "#fff") + oval(50, 48, 5, 4, "#fff") + eye(43, 70, 3) + eye(57, 70, 3) + smile(50, 76, 4),
      snowflake: ring(6, 50, 50, path("M50 50V8M50 20l-10-9M50 20l10-9M50 34l-10-9M50 34l10-9", "none", `stroke="${INK}" stroke-width="9"`)) + ring(6, 50, 50, path("M50 50V8M50 20l-10-9M50 20l10-9M50 34l-10-9M50 34l10-9", "none", 'stroke="#9ADBFF" stroke-width="5"')) + oval(50, 50, 7, 7, "white"),
      cactus: path("M36 62C10 66 8 48 12 32c2-8 14-8 14 2 0 10-2 14 12 14zM64 52c22 2 26-10 24-26-2-8-12-8-13 0 0 8 0 12-11 12z", "green") + path("M34 82V26c0-24 32-24 32 0v56z", "green") + path("M44 24v50M56 24v50", "none", 'stroke="#16804C" stroke-width="2" stroke-dasharray="3 6"') + ring(5, 50, 8, oval(50, 3, 3.5, 5, "pink", 'stroke-width="1.5"')) + oval(50, 8, 3, 3, "yellow", 'stroke-width="1.5"') + eye(43, 42, 3.5) + eye(57, 42, 3.5) + smile(50, 49, 4) + path("M24 78h52l-6 20H30z", "orange"),
      leaf: path("M14 88C6 50 26 12 90 10 92 64 62 94 24 80z", "lime") + path("M8 96C28 70 48 48 76 24M34 70l-4-22M34 70l24 2M50 53l-2-22M50 53l24 0", "none", 'stroke="#5FA31A" stroke-width="3"') + shine(44, 28, 12, 4, -34),
    },
  },
  food: {
    label: "Yummy",
    icon: "cupcake",
    stickers: {
      pizza: path("M50 96L8 24c26-14 58-14 84 0z", "yellow") + path("M8 24C4 14 10 8 18 8c22-8 42-8 64 0 8 0 14 6 10 16-26-12-58-12-84 0z", "tan") + oval(36, 36, 8, 8, "red") + oval(62, 34, 8, 8, "red") + oval(50, 60, 8, 8, "red") + path("M48 42q5-6 8 0M30 50q5 5 8 0M60 50q3 6 8 1", "none", 'stroke="#16804C" stroke-width="3.5"') + path("M70 62c2 8-2 12-4 8l1-6", "yellow", 'stroke-width="1.8"'),
      icecream: path("M28 50l22 48 22-48z", "tan") + path("M36 66l28-14M42 80l24-20M64 66L36 52M58 80L34 60", "none", 'stroke="#CB8F52" stroke-width="2"') + oval(34, 38, 17, 17, "pink") + oval(66, 38, 17, 17, "sky") + oval(50, 24, 18, 17, "white") + path("M26 50q6 10 12 0q6 12 12 0q6 10 12 0q6 8 12 0", "pink") + oval(50, 6, 5, 5, "red") + path("M42 18l4 2M56 14l3 4M50 28l4-2M60 26l3 3", "none", 'stroke="#FF5B4A" stroke-width="2.6"') + shine(42, 15, 4, 2),
      cupcake: path("M20 56h60l-8 38H28z", "sky") + path("M34 58l3 35M50 58v35M66 58l-3 35", "none", 'stroke="#4FA8E0" stroke-width="2.5"') + path("M16 60C6 52 14 40 24 42c-2-12 8-18 16-14 2-12 18-12 20 0 10-4 18 4 16 14 10-2 18 10 8 18-20 6-48 6-68 0z", "pink") + path("M28 48q20 8 42-2M40 33q10 4 20-1", "none", 'stroke="#E04F92" stroke-width="2"') + oval(50, 14, 7, 7, "red") + path("M50 7q2-6 8-5") + shine(48, 12, 2, 1.5) + path("M32 40l4 2M56 42l4-3M66 50l3 3M42 52l4-1M24 52l3-3", "none", 'stroke="#FFC93C" stroke-width="3"'),
      apple: path("M50 28C36 14 8 22 10 52c2 26 20 44 32 42 6-1 10-1 16 0 12 2 30-16 32-42C92 22 64 14 50 28z", "red") + path("M50 30c0-10 2-16 8-22", "none", 'stroke-width="4"') + path("M56 16c8-10 20-10 26-6-4 10-16 14-26 6z", "green") + shine(27, 42, 5, 11, 22) + eye(40, 56, 3.6) + eye(60, 56, 3.6) + smile(50, 64, 6),
      donut: path("M50 12a42 40 0 1 0 .1 0zM50 37a13 11 0 1 1-.1 0z", "tan", 'fill-rule="evenodd"') + path("M50 12c24 0 42 18 40 40-2 10-10 4-16 8s-8 14-16 10-10 6-18 4-6-12-14-12-16 2-16-12c0-22 18-38 40-38zM50 37a13 11 0 1 0 .1 0z", "pink", 'fill-rule="evenodd"') + ["26 32 #FFC93C 20", "44 22 #3A8DFF -30", "64 24 #fff 40", "78 40 #2FB86E 70", "24 50 #fff -50", "72 56 #FFC93C 10", "38 68 #3A8DFF 60", "56 62 #2FB86E 0"].map((s) => { const [x, y, c, r] = s.split(" "); return `<rect x="${Number(x) - 4}" y="${Number(y) - 1.5}" width="8" height="3" rx="1.5" fill="${c}" ${FLAT} transform="rotate(${r} ${x} ${y})"/>`; }).join(""),
      strawberry: path("M50 96C26 86 6 54 14 34c6-14 24-14 36-8 12-6 30-6 36 8 8 20-12 52-36 62z", "red") + path("M50 30C38 36 28 34 22 26c8-2 12-4 14-8-4-4-4-8-3-10 6 0 12 4 17 10 5-6 11-10 17-10 1 2 1 6-3 10 2 4 6 6 14 8-6 8-16 10-28 4z", "green") + seeds([[28, 46], [44, 44], [60, 46], [74, 46], [36, 60], [66, 60], [44, 80], [58, 78], [50, 90]], "#FFE48A") + eye(43, 60, 3) + eye(58, 60, 3) + smile(50.5, 66, 4),
      burger: path("M10 42C10 18 30 10 50 10s40 8 40 32z", "orange") + seeds([[32, 24], [46, 18], [62, 22], [74, 32], [54, 30], [26, 34], [40, 32]], "#FFF3A6", 60) + path("M6 50q8-10 16 0q8 8 16 0q8-8 16 0q8 8 16 0q8-8 16 0q6 4 8-2v-8H8z", "lime") + path("M8 48h84l-14 5-8 8-8-8z", "yellow") + box(8, 56, 84, 14, 7, "brown") + path("M12 72h76c2 14-6 18-14 18H26c-8 0-16-4-14-18z", "orange") + shine(30, 18, 9, 3, -20),
      melon: path("M4 38C10 74 30 90 50 90s40-16 46-52z", "green") + path("M10 38c6 28 24 42 40 42s34-14 40-42z", "#F2FFD6", FLAT) + path("M14 38c6 24 20 36 36 36s30-12 36-36z", "red", FLAT) + path("M4 38h92") + seeds([[28, 46], [42, 46], [58, 46], [72, 46], [36, 58], [50, 60], [64, 58]], INK) ,
      cookie: path("M88 34c-8 2-14-2-14-10-10 2-16-4-14-14C32 2 8 22 8 50s20 42 42 42 46-20 38-58z", "tan") + [[32, 30, 6], [54, 36, 5], [28, 54, 6], [50, 60, 7], [72, 54, 5], [38, 76, 5], [62, 78, 6]].map(([x, y, r]) => oval(x, y, r, r * 0.85, "brown", 'stroke-width="1.6"')).join("") + oval(86, 14, 2.5, 2.5, "tan", 'stroke-width="1.6"') + oval(94, 22, 1.8, 1.8, "tan", 'stroke-width="1.6"'),
    },
  },
  things: {
    label: "Things",
    icon: "car",
    stickers: {
      car: path("M4 66c0-14 6-18 18-20 6-14 14-22 30-22 18 0 24 10 30 22 10 2 14 8 14 20 0 6-2 8-6 8H10c-4 0-6-2-6-8z", "red") + path("M30 46c4-10 10-14 18-14v14zM54 32c12 0 16 6 20 14H54z", "sky") + path("M51 48v26M58 54h6", "none", 'stroke-width="1.8"') + mirrored(oval(26, 74, 13, 13, "dark") + oval(26, 74, 6, 6, "gray")) + oval(92, 58, 3.5, 4.5, "yellow") + oval(7, 58, 2.5, 4, "orange") + shine(40, 28, 8, 2, -18),
      train: box(8, 22, 34, 48, 4, "blue") + box(4, 14, 42, 10, 4, "red") + box(14, 30, 20, 18, 3, "sky") + path("M42 42h38c10 0 14 8 14 14v14H42z", "green") + path("M66 42l-3-16h18l-3 16z", "red") + oval(56, 42, 7, 6, "yellow") + oval(60, 14, 7, 6, "white") + oval(46, 7, 5, 4, "white") + path("M88 70l10 14H80z", "orange") + [18, 40, 62, 82].map((x) => oval(x, 78, 11, 11, "dark") + oval(x, 78, 4.5, 4.5, "yellow")).join("") + path("M18 78h64", "none", 'stroke="#B4C0D3" stroke-width="4"') + shine(24, 35, 6, 2),
      boat: path("M50 62V8", "none", 'stroke-width="4"') + path("M54 12c20 10 30 26 32 42H54z", "red") + path("M46 20C32 28 22 40 18 54h28z", "white") + path("M50 8l-14 5 14 5z", "yellow") + path("M6 62h88c-4 18-12 28-22 28H28C18 90 10 80 6 62z", "brown") + path("M9 72h82", "none", 'stroke="#fff" stroke-width="4"') + path("M2 90q8-8 16 0q8 8 16 0q8-8 16 0q8 8 16 0q8-8 16 0q8 8 16 0v8H2z", "blue"),
      balloon: path("M38 68l4 14M62 68l-4 14M50 70v12", "none", 'stroke-width="1.8"') + path("M50 4c26 0 36 18 34 36-2 14-14 24-22 32H38C30 64 18 54 16 40 14 22 24 4 50 4z", "yellow") + path("M50 4C34 6 30 22 32 40c1 14 4 24 8 32h20c4-8 7-18 8-32C70 22 66 6 50 4z", "red") + path("M50 4c-8 4-10 20-9 36 0 14 2 24 4 32h10c2-8 4-18 4-32 1-16-1-32-9-36z", "sky") + box(38, 81, 24, 16, 4, "brown") + path("M39 87h22", "none", 'stroke-width="1.5"') + shine(28, 26, 4, 10, 18),
      heart: path(HEART, "red") + shine(27, 30, 10, 6, -42) + shine(18, 44, 2.5, 3.5, 0),
      gift: box(12, 44, 76, 48, 5, "purple") + box(6, 30, 88, 18, 5, "purple") + path("M42 30h16v62H42z", "yellow") + path("M50 30C34 32 20 24 26 12s22 2 24 18zM50 30c16 2 30-6 24-18s-22 2-24 18z", "yellow") + oval(50, 29, 6, 5, "orange") + path("M34 20q8 0 12 7M66 20q-8 0-12 7") + shine(20, 36, 9, 2, 0),
      ball: oval(50, 50, 42, 42, "white") + path("M50 34l16 12-6 18H40l-6-18z", INK) + ring(5, 50, 50, path("M50 34V20M36 12l14 8 14-8") + path("M36 11.5l14 8.5 14-8.5q-14-5-28 0z", INK)) + shine(32, 26, 9, 4),
      house: box(66, 14, 12, 24, 2, "red") + path("M16 46h68v48H16z", "yellow") + path("M4 50L50 10l46 40c-4 6-8 4-12 0L50 22 16 50c-4 4-8 6-12 0z", "red") + path("M16 50L50 22l34 28", "none", 'stroke-width="0"') + path("M42 94V72c0-10 18-10 18 0v22z", "blue") + oval(56, 82, 1.8, 1.8, "yellow", 'stroke-width="1"') + box(22, 58, 14, 14, 2, "sky") + box(66, 58, 14, 14, 2, "sky") + path("M29 58v14M22 65h14M73 58v14M66 65h14", "none", 'stroke-width="1.8"') + oval(50, 42, 6, 6, "sky"),
      guitar: path("M62 42L88 12", "none", 'stroke-width="11"') + path("M62 42L88 12", "none", 'stroke="#A0673C" stroke-width="7"') + path("M82 10l8-8 9 8-8 9z", "brown") + path("M58 34c10 0 14 8 10 16-2 6 0 10-2 18-4 20-24 30-42 24S2 66 8 50c4-10 14-12 22-12 10 0 16-6 28-4z", "orange") + oval(44, 56, 10, 10, "dark") + path("M22 74l12 12", "none", 'stroke-width="5"') + path("M27 81l57-66M30 84l57-66", "none", 'stroke="#F6F9FF" stroke-width="1.2"') + shine(18, 54, 4, 8, 34),
    },
  },
} as const satisfies Record<string, StickerSheet>;

export type SheetId = keyof typeof SHEETS;
