import { MATERIAL } from "@/lib/builders/recolor";
import { YEN_EVENTS } from "@/lib/builders/stock/yen-events";
import type { LiveDemo } from "@/lib/website/types";

/**
 * Home's trading chart: the technical analysis demo, which plays its weeks one by one, with the news on the price. The low card
 * has no room for that demo's own proportions, so the axes and their plots are set here, each layer in its own color.
 */

/** A year of weeks at a time. It starts just before Japan's record day and plays to the last week of the data. */
const REPLAY = { weeks: 52, from: "2026-07-20", to: "2026-12-14" };
const FROM = "2025-07-21";
const [mint, violet, orange, blue] = MATERIAL.palette;
const { gain, loss } = MATERIAL.tone!;

const line = (value: string, stroke: string, width = 2) => ({ type: "line", value, style: { line: { stroke, "stroke-width": width } } });
const columns = (value: string, fill: string) => ({ type: "column", value, style: { column: { fill, stroke: fill }, bar: { fill } } });
const candle = (color: string) => ({ fill: color, stroke: color });

export const TRADING: LiveDemo = {
  slug: "technical-analysis-dashboard",
  label: "Trading",
  tone: "violet",
  title: "US dollar in Japanese yen, week by week",
  replay: REPLAY,
  notes: { V: "Japan votes", J: "Japan buys yen", U: "Record day", R: "Rate rise" },
  changes: {
    chart: { canvasHeightProportion: "13:4:5", interCanvasSpace: "14", style: { background: { "fill-opacity": 0, stroke: "none", "stroke-width": 0, "stroke-opacity": 0 }, canvas: { "fill-opacity": 0 } }, paletteColors: [violet, orange, violet, gain, loss, blue, orange].join(",") },
    // All of the height goes to the plots. Without the navigator a candlestick's tooltip throws, so the crosshair does its work.
    caption: {},
    tooltip: { enabled: "0" },
    navigator: { enabled: 0 },
    legend: { enabled: 0 },
    extensions: { standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    xAxis: { initialInterval: { from: FROM, to: REPLAY.from }, binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] } },
    yAxis: [
      {
        title: "Yen per dollar",
        format: { prefix: "¥" },
        min: 140,
        plot: [
          { type: "area-range", name: "Bands", value: { high: "Upper", low: "Lower" }, style: { area: { "fill-opacity": 0.1 }, line: { stroke: violet, "stroke-width": 1, "stroke-opacity": 0.45 } } },
          { type: "candlestick", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" }, style: { bull: candle(gain), bear: candle(loss), "bull-wick": { stroke: gain }, "bear-wick": { stroke: loss } } },
          line("Average", orange),
        ],
      },
      { title: "RSI", min: 20, max: 80, plot: [{ type: "smooth-area", value: "RSI", style: { area: { fill: mint, "fill-opacity": 0.18 }, line: { stroke: mint, "stroke-width": 2 } } }] },
      { title: "MACD", plot: [columns("Above zero", gain), columns("Below zero", loss), line("MACD", blue), line("Signal", orange)] },
    ],
    datamarker: YEN_EVENTS.filter(([week]) => week >= FROM).map(([time, identifier]) => ({ value: "Close", time, timeformat: "%Y-%m-%d", type: "flag", identifier })),
  },
};
