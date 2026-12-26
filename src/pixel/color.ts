export const toNumber = (hex: string): number => parseInt(hex.slice(1), 16);
export const toHex = (color: number): string => `#${color.toString(16).padStart(6, "0").toUpperCase()}`;

/** A bright color from around the rainbow. */
export function rainbow(hue: number): number {
  const channel = (offset: number): number => {
    const k = (offset + hue / 30) % 12;
    return Math.round(255 * (0.55 - 0.43 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (channel(0) << 16) | (channel(8) << 8) | channel(4);
}
