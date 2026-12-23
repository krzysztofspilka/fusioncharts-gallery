import type { ChartMode } from "@/lib/skins";

/**
 * How every FusionCharts map on the site reacts to the pointer: a hovered area keeps its own colour, a little
 * brighter on dark maps and a little deeper on light ones, and gets a clear outline. One shared hover fill, usually
 * grey, read as "no data" and hid the value's colour.
 *
 * FusionCharts applies a single hover fill to every area unless each area names its own, and its brightness option
 * doesn't reach map areas. So:
 * - spread `mapHover(mode)` into the map's chart attributes, and set no `entityFillHoverColor`, `hoverFillColor` or
 *   `hoverColor` there;
 * - give every area with data its own `...hoverFill(color, mode)`. For a colour range, `rangeColor` finds the colour
 *   FusionCharts paints for a value.
 * Areas without data don't react at all.
 */
export function mapHover(mode: ChartMode) {
  return {
    showEntityHoverEffect: "1",
    entityFillHoverAlpha: "100",
    entityBorderHoverColor: mode === "dark" ? "#f4f6fb" : "#14161d",
    entityBorderHoverAlpha: "100",
    entityBorderHoverThickness: "2",
    hoverOnNull: "0",
  } as const;
}

/**
 * An area's own hover fill: its colour, lifted on a dark map and deepened on a light one. A neutral grey keeps its
 * fill and gets only the outline: on maps grey means "no result yet", and a lighter grey would read as another state.
 */
export function hoverFill(color: string | undefined, mode: ChartMode): { fillHoverColor?: string } {
  if (!color) return {};
  if (chroma(color) < 0.16) return { fillHoverColor: color };
  // Lightness moves while hue and saturation stay, so a muted teal turns a brighter teal rather than a greyer one.
  return { fillHoverColor: shiftLightness(color, mode === "dark" ? 0.12 : -0.1) };
}

/** The colour with its HSL lightness moved by `delta` (from -1 to 1), keeping its hue and saturation. */
function shiftLightness(hex: string, delta: number): string {
  const [r, g, b] = rgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  const light = Math.min(0.92, Math.max(0.08, l + delta));
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = light - c / 2;
  const [r1, g1, b1] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return `#${[r1, g1, b1].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * How much colour a hex colour carries, from 0 for grey to 1 for a pure hue: the gap between its strongest and weakest
 * channel. Unlike HSL saturation it stays low for the slate greys of both themes, light or dark.
 */
function chroma(hex: string): number {
  const channels = rgb(hex);
  return (Math.max(...channels) - Math.min(...channels)) / 255;
}

interface ColorRange {
  gradient?: string;
  minvalue?: string;
  code?: string;
  color?: { minvalue?: string; maxvalue: string; code: string }[];
}

/** The colour FusionCharts paints for `value` on a map's `colorrange`, gradient or banded. */
export function rangeColor(value: number | string | undefined, range: ColorRange): string | undefined {
  const v = Number(value);
  if (value === undefined || Number.isNaN(v)) return undefined;
  const bands = range.color ?? [];
  if (range.gradient === "1") {
    const stops = [{ at: Number(range.minvalue ?? 0), code: range.code ?? bands[0]?.code }, ...bands.map((b) => ({ at: Number(b.maxvalue), code: b.code }))];
    if (v <= stops[0].at) return stops[0].code;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1];
      const b = stops[i];
      if (v <= b.at && a.code && b.code) return blend(a.code, b.code, (v - a.at) / (b.at - a.at || 1));
    }
    return stops[stops.length - 1].code;
  }
  return bands.find((b) => v >= Number(b.minvalue ?? -Infinity) && v <= Number(b.maxvalue))?.code;
}

function rgb(hex: string): number[] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

function blend(from: string, to: string, amount: number): string {
  const a = rgb(from);
  const b = rgb(to);
  const t = Math.min(1, Math.max(0, amount));
  return `#${a.map((c, i) => Math.round(c + (b[i] - c) * t).toString(16).padStart(2, "0")).join("")}`;
}
