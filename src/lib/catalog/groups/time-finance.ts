import type { ChartGroup } from "@/lib/catalog/types";

export const timeFinance: ChartGroup = {
  id: "time-finance",
  label: "Time & Finance",
  items: [
    {
      slug: "time-series",
      title: "Time Series",
      type: "timeseries",
      packs: ["timeseries"],
      blurb: "Date-indexed values with zoom and crosshair",
      tags: ["time series", "trend", "zoom", "dates", "range"],
    },
    {
      slug: "zoom-line",
      title: "Zoom Line",
      type: "zoomline",
      packs: ["zoomline"],
      blurb: "Pan and zoom across a dense series",
      tags: ["zoom", "pan", "dense", "trend", "interactive"],
    },
    {
      slug: "zoom-line-dual-axis",
      title: "Zoom Line, Dual Axis",
      type: "zoomlinedy",
      packs: ["zoomline"],
      blurb: "A zoomable line chart with a second y-axis",
      tags: ["zoom line", "dual axis", "pan", "dense", "trend"],
    },
    {
      slug: "candlestick",
      title: "Candlestick",
      type: "candlestick",
      packs: ["powercharts"],
      blurb: "OHLC financial price action",
      tags: ["finance", "OHLC", "candlestick", "trading", "stock"],
    },
    {
      slug: "kagi",
      title: "Kagi",
      type: "kagi",
      packs: ["powercharts"],
      blurb: "Price trend shown by reversals, with time left out",
      tags: ["kagi", "finance", "price", "reversal", "trend"],
    },
    {
      slug: "waterfall",
      title: "Waterfall",
      type: "waterfall2d",
      packs: ["powercharts"],
      blurb: "Cumulative additive change to a total",
      tags: ["waterfall", "bridge", "cumulative", "variance", "finance"],
    },
  ],
};
