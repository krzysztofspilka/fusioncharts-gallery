import type { ChartConfig } from "@/lib/builders/shared";
import { novaTokens, type ChartMode, type NovaTokens } from "@/lib/skins";

/** The colors of a chart: a palette in the order of the demos' own, and what gains, losses and the rest are drawn in. */
export interface ChartColors {
  palette: readonly string[];
  tone?: NovaTokens["tone"];
  /** For lines and words the demos draw in the darkest ink. */
  ink?: string;
}

/** Bright and warm, after the accent colors of Material Design. Home's demos wear them. */
export const MATERIAL: ChartColors = {
  palette: ["#00BFA5", "#7C4DFF", "#FF9100", "#2979FF", "#00B8D4", "#FF4081", "#D500F9", "#FFC400", "#651FFF", "#448AFF", "#00C853", "#90A4AE"],
  tone: { gain: "#00BFA5", loss: "#FF5370", warn: "#FFAB00", neutral: "#90A4AE" },
  ink: "#311B92",
};

/** A demo's chart in other colors: each color of the demos' own gives way to the one in the same place. */
export function recolor(config: ChartConfig, mode: ChartMode, { palette, tone, ink }: ChartColors): ChartConfig {
  const own = novaTokens(mode);
  const next = new Map(own.palette.map((color, i) => [color.toLowerCase(), palette[i]]));
  if (tone) for (const key of ["gain", "loss", "warn", "neutral"] as const) next.set(own.tone[key].toLowerCase(), tone[key]);
  if (ink) next.set(own.ink.text.toLowerCase(), ink);
  const text = JSON.stringify(config.dataSource).replace(/#[0-9a-f]{6}\b/gi, (color) => next.get(color.toLowerCase()) ?? color);
  const dataSource = JSON.parse(text) as Record<string, unknown> & { yAxis?: { plot?: unknown }[] };
  // Candles take their colors from the theme, so these are said outright.
  if (tone) {
    const candle = (color: string) => ({ fill: color, stroke: color });
    const style = { bull: candle(tone.gain), bear: candle(tone.loss), "bull-wick": { stroke: tone.gain }, "bear-wick": { stroke: tone.loss } };
    dataSource.yAxis = dataSource.yAxis?.map((axis) => ({ ...axis, plot: [axis.plot].flat().map((plot) => (isCandles(plot) ? { ...plot, style } : plot)) }));
  }
  return { ...config, dataSource };
}

const isCandles = (plot: unknown): plot is { type: "candlestick" } => (plot as { type?: string } | undefined)?.type === "candlestick";
