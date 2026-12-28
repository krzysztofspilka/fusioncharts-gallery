import type { DrawerId } from "@/components/comparisons/drawings";
import { withBase } from "@/lib/base-path";
import type { COMPARISON_ORDER } from "@/lib/comparisons/paths";
import type { Library } from "@/lib/comparisons/types";

/**
 * The widget on each comparison page: one chart, drawn by FusionCharts and by the other library, with the code of both.
 * The code is read as text from the files in `code/`, and `components/comparisons/drawings.ts` runs those same files.
 */

type Preview =
  /** The chart itself, drawn in the browser. */
  | { kind: "live"; id: DrawerId }
  /** A picture the library's own tool made from the code, one for each theme. */
  | { kind: "picture"; light: string; dark: string }
  /** The library's license doesn't cover a page like this one, so only its code is shown. */
  | { kind: "none" };

/** One half of the widget: a product, its chart and its code. */
export interface Half {
  name: string;
  /** The code's file in `code/`. */
  file: string;
  code: string;
  preview: Preview;
}

interface Widget {
  file: string;
  /** Live unless it says otherwise. The licenses behind "none" are in docs/legal-review.md. */
  preview?: "picture" | "none";
  /** The other library draws from React, so FusionCharts shows its React code too. */
  react?: true;
}

const WIDGETS: Record<Exclude<(typeof COMPARISON_ORDER)[number], "fusioncharts">, Widget> = {
  highcharts: { file: "highcharts.js", preview: "none" },
  amcharts: { file: "amcharts.js" },
  "ag-charts": { file: "ag-charts.js" },
  apexcharts: { file: "apexcharts.js", preview: "none" },
  "mui-x-charts": { file: "mui-x-charts.jsx", react: true },
  syncfusion: { file: "syncfusion.js", preview: "none" },
  "kendo-ui": { file: "kendo-ui.js", preview: "none" },
  "chart-js": { file: "chart-js.js" },
  echarts: { file: "echarts.js" },
  d3: { file: "d3.js" },
  recharts: { file: "recharts.jsx", react: true },
  plotly: { file: "plotly.js" },
  "google-charts": { file: "google-charts.js", preview: "picture" },
  "vega-lite": { file: "vega-lite.js" },
  nivo: { file: "nivo.jsx", react: true },
  visx: { file: "visx.jsx", react: true },
  victory: { file: "victory.jsx", react: true },
  "ngx-charts": { file: "ngx-charts.ts.txt" },
  "antv-g2": { file: "antv-g2.js" },
  matplotlib: { file: "matplotlib.py", preview: "picture" },
  bokeh: { file: "bokeh.js" },
  quickchart: { file: "quickchart.js", preview: "picture" },
};

const FILES = import.meta.glob<string>("./code/*", { query: "?raw", import: "default", eager: true });

function codeOf(file: string): string {
  const text = FILES[`./code/${file}`];
  if (!text) throw new Error(`No code in src/lib/comparisons/code/${file}`);
  return text.trimEnd();
}

/** FusionCharts' own code as a reader needs it. The chart on the page follows the site's theme, so its file loads two themes. One is enough for an app. */
const inOneTheme = (code: string): string =>
  code
    .split("\n")
    .filter((line) => !/^(import NovaDark|NovaDark\()/.test(line))
    .join("\n")
    .replace("NovaDark, ", "")
    .replace('dark ? "nova-dark" : "nova-light"', '"nova-light"')
    .replace("(box, dark)", "(box)")
    .replace("({ dark })", "()");

function previewOf(slug: string, { preview }: Widget): Preview {
  if (preview === "picture") return { kind: "picture", light: withBase(`/comparisons/${slug}-light.webp`), dark: withBase(`/comparisons/${slug}-dark.webp`) };
  if (preview === "none") return { kind: "none" };
  return { kind: "live", id: slug as DrawerId };
}

/** The two halves of a library's widget: FusionCharts first, then the library. */
export function widgetOf(library: Library): readonly [Half, Half] {
  const widget: Widget | undefined = WIDGETS[library.slug as keyof typeof WIDGETS];
  if (!widget) throw new Error(`No widget for "${library.slug}" in src/lib/comparisons/widgets.ts`);
  const own = widget.react ? ({ id: "fusioncharts-react", file: "fusioncharts-react.jsx" } as const) : ({ id: "fusioncharts", file: "fusioncharts.js" } as const);
  return [
    { name: "FusionCharts", file: own.file, code: inOneTheme(codeOf(own.file)), preview: { kind: "live", id: own.id } },
    { name: library.name, file: widget.file, code: codeOf(widget.file), preview: previewOf(library.slug, widget) },
  ];
}

/** What both charts draw, for the line under them, and where the numbers come from, for the page's Markdown. */
export const WIDGET_DATA = "Electricity from solar panels in 2024, in terawatt-hours";
export const WIDGET_SOURCE = "Source: Ember";
