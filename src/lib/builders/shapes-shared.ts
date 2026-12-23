import { surface, type Attrs, type BuildContext } from "@/lib/builders/shared";

/*
 * Helpers the hand-drawn demos share. Each one has a twin as printed code, so the Code tab builds the same shapes.
 */

/**
 * Room at the top of a drawing for the chart's caption and source line, in drawing units. The caption keeps its pixel
 * size while the drawing scales, so this fits a chart 560 px wide; on a narrower chart the page moves the drawing down
 * below the caption (`clearCaption` in drawing.ts).
 */
export const CAPTION_ROOM = 56;

/** Colours for the drawn parts of a drawing: text, axis labels, grid lines and the card behind it, light or dark. */
export function inks(ctx: BuildContext) {
  const dark = ctx.mode === "dark";
  return {
    text: ctx.ink.text,
    label: ctx.ink.label,
    muted: ctx.ink.subtext,
    grid: dark ? "#2A2F3E" : "#E3E7F0",
    surface: surface(ctx.mode),
  };
}

/** A text annotation centred on its point, in the label colour unless `extra` says otherwise. */
export const textMaker =
  (color: string) =>
  (id: string, value: string, x: number, y: number, size = 12, extra: Attrs = {}): Attrs => ({
    id,
    type: "text",
    text: value,
    x: x.toFixed(1),
    y: y.toFixed(1),
    fontsize: String(size),
    color,
    align: "center",
    valign: "middle",
    ...extra,
  });

/** The same helper as printed code; it reads the colour from `label`. */
export const TEXT_CODE = [
  "const text = (id = \"\", value = \"\", x = 0, y = 0, size = 12, extra = {}) => ({",
  '  id, type: "text", text: value, x: x.toFixed(1), y: y.toFixed(1), fontsize: String(size), color: label, align: "center", valign: "middle", ...extra,',
  "});",
].join("\n");

/** Seeded random numbers from 0 to 1, small enough to print in the Code tab. */
export function seededRandom(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

export const RANDOM_CODE = (seed: number) =>
  [`let state = ${seed};`, "const random = () => (state = (state * 16807) % 2147483647) / 2147483647;"].join("\n");

/** Dark text on light fills and white text on dark ones, by the fill's relative luminance. */
export function readableOn(fill: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(fill.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.38 ? "#1F2333" : "#FFFFFF";
}
