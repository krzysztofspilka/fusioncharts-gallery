/**
 * The soft colors of the Data sources and Integrations tiles, one for each category, from the family the Charts gallery's
 * group chips use. `.tint-tile` in styles/global.css washes a tile with its category's color, a shade that suits each
 * theme. Categories that follow each other on a page take colors that look clearly different.
 */
const TINTS = {
  violet: "#6d4bff",
  amber: "#f5a623",
  sky: "#38bdf8",
  pink: "#ff6b9d",
  lime: "#a3e635",
  magenta: "#d946ef",
  teal: "#28d9c5",
  orange: "#ff7a59",
  green: "#22c55e",
} as const;

export type Tint = keyof typeof TINTS;

/** A category's color as an inline style, for each of its tiles. */
export const tintStyle = (tint: Tint): string => `--tint: ${TINTS[tint]}`;
