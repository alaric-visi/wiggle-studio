// Building blocks for the stickers. Each sticker is a 100×100 SVG drawing with a
// navy outline, colored with these shaded paints: fill="url(#red)" and so on.

const PAINTS: Record<string, [light: string, middle: string, dark: string]> = {
  red: ["#FF9C86", "#FF5B4A", "#C92F2C"],
  orange: ["#FFD08A", "#FF9F1C", "#DB6F00"],
  yellow: ["#FFF3A6", "#FFC93C", "#EE9A12"],
  green: ["#96EDA6", "#2FB86E", "#16804C"],
  lime: ["#E0FA94", "#9BDB3F", "#5FA31A"],
  blue: ["#A4D3FF", "#3A8DFF", "#1C57C9"],
  sky: ["#EAF9FF", "#9ADBFF", "#4FA8E0"],
  purple: ["#D9BAFF", "#9B5CFF", "#6428C9"],
  pink: ["#FFDCEB", "#FF8FC0", "#E04F92"],
  brown: ["#D8A070", "#A0673C", "#673B1C"],
  tan: ["#FFEACB", "#F2C48D", "#CB8F52"],
  white: ["#FFFFFF", "#F6F9FF", "#C3D1E8"],
  gray: ["#F0F4FA", "#B4C0D3", "#74829C"],
  dark: ["#5C6C9F", "#2C3A6E", "#141D42"],
};

const DEFS = Object.entries(PAINTS)
  .map(([name, [light, middle, dark]]) =>
    `<radialGradient id="${name}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="${light}"/><stop offset=".48" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`)
  .join("");

export const INK = "#1D2B5A";

/** A finished SVG document from the shapes inside it. */
export function svg(art: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-4 -4 108 108"><defs>${DEFS}</defs><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none">${art}</g></svg>`;
}

export const path = (d: string, fill = "none", more = ""): string =>
  `<path d="${d}" fill="${paint(fill)}" ${more}/>`;
export const oval = (x: number, y: number, rx: number, ry = rx, fill = "white", more = ""): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(fill)}" ${more}/>`;
export const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = ""): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${paint(fill)}" ${more}/>`;

function paint(name: string): string {
  return name in PAINTS ? `url(#${name})` : name;
}

/** No outline. */
export const FLAT = 'stroke="none"';

/** A soft highlight. */
export const shine = (x: number, y: number, rx: number, ry: number, turn = -30, opacity = 0.65): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="#fff" opacity="${opacity}" ${FLAT}/>`;

/** A bright, shiny eye. */
export const eye = (x: number, y: number, r: number): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="${INK}" ${FLAT}/><circle cx="${x - r * 0.3}" cy="${y - r * 0.42}" r="${r * 0.4}" fill="#fff" ${FLAT}/><circle cx="${x + r * 0.35}" cy="${y + r * 0.45}" r="${r * 0.19}" fill="#fff" ${FLAT}/>`;

export const cheeks = (x1: number, x2: number, y: number, r = 4): string =>
  [x1, x2].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.65}" fill="#FF7E93" opacity=".6" ${FLAT}/>`).join("");

export const smile = (x: number, y: number, w: number, h = w * 0.55): string =>
  path(`M${x - w} ${y}q${w} ${h * 2} ${w * 2} 0`);

/** The same art again, turned about a point. */
export const ring = (count: number, x: number, y: number, art: string): string =>
  Array.from({ length: count }, (_, i) => `<g transform="rotate(${(i * 360) / count} ${x} ${y})">${art}</g>`).join("");

export const mirrored = (art: string): string => `${art}<g transform="matrix(-1 0 0 1 100 0)">${art}</g>`;
