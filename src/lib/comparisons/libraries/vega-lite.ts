import type { Library } from "@/lib/comparisons/types";

const REPO = { name: "GitHub: vega/vega-lite", url: "https://github.com/vega/vega-lite" };
const NPM = { name: "npm: vega-lite", url: "https://www.npmjs.com/package/vega-lite" };
const MARKS = { name: "Vega-Lite docs: marks", url: "https://vega.github.io/vega-lite/docs/mark.html" };
const EXAMPLES = { name: "Vega-Lite docs: example gallery", url: "https://vega.github.io/vega-lite/examples/" };
const EMBED = { name: "GitHub: vega/vega-embed", url: "https://github.com/vega/vega-embed" };

export const library: Library = {
  slug: "vega-lite",
  name: "Vega-Lite",
  tagline: "A grammar for interactive graphics",
  website: "https://vega.github.io/vega-lite/",
  repo: "https://github.com/vega/vega-lite",
  summary:
    "Vega-Lite is a high-level grammar of interactive graphics, written as concise JSON. Its specs compile to Vega, which draws the chart. It suits analysts and researchers who think in terms of data fields and encodings.",
  facts: {
    licence: {
      value: "BSD-3-Clause",
      sources: [REPO, NPM],
    },
    cost: {
      value: "Free",
      note: "The BSD-3-Clause license allows commercial use at no cost.",
      sources: [REPO],
    },
    rendering: {
      value: "SVG or Canvas",
      note: "Vega-Embed renders with SVG by default and can switch to canvas.",
      sources: [EMBED],
    },
    chartTypes: {
      value: "17 mark types",
      note: "As listed in its docs, which build charts by combining marks rather than picking from fixed types.",
      sources: [MARKS],
    },
    maps: {
      value: "Built in (geoshape)",
      note: "Geoshape marks draw GeoJSON shapes through map projections.",
      sources: [{ name: "Vega-Lite docs: geoshape", url: "https://vega.github.io/vega-lite/docs/geoshape.html" }, EXAMPLES],
    },
    stock: {
      value: "Built from marks",
      note: "Its gallery shows a candlestick chart layered from basic marks.",
      sources: [EXAMPLES],
    },
    gantt: {
      value: "Built from marks",
      note: "Its gallery includes a gantt chart made of ranged bars.",
      sources: [EXAMPLES],
    },
    gauges: {
      value: "Not included",
      note: "Its mark list and example gallery include no gauge.",
      sources: [MARKS, EXAMPLES],
    },
    frameworks: {
      value: "React (react-vega)",
      note: "react-vega lives in the Vega GitHub organization, and Vega-Embed works in any web page.",
      sources: [{ name: "GitHub: vega/react-vega", url: "https://github.com/vega/react-vega" }, EMBED],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package.",
      sources: [NPM, REPO],
    },
    accessibility: {
      value: "ARIA labels in SVG output",
      note: "A description property sets the aria-label for marks when rendering to SVG.",
      sources: [MARKS],
    },
    export: {
      value: "PNG and SVG via Vega-Embed",
      note: "The Vega-Embed actions menu offers both formats by default.",
      sources: [EMBED],
    },
    size: {
      value: "283 KB min+gzip",
      note: "The whole vega-lite 6.5.0 package with the Vega runtime it imports, measured by bundlejs.",
      sources: [{ name: "bundlejs: vega-lite size", url: "https://bundlejs.com/?q=vega-lite" }],
    },
  },
  strengths: [
    "A short JSON spec can describe a chart, including its interactions.",
    "Charts are built from marks and encodings, so unusual designs need no new chart type.",
    "Layered and multi-view displays, such as small multiples, are part of the grammar.",
    "It grew out of award-winning research and is free under the BSD-3-Clause license.",
  ],
  fusionFits: [
    "FusionCharts has ready-made gauges and stock charts, so there is no need to compose them from marks.",
    "FusionCharts comes with 2,000+ maps as its makers count them, while Vega-Lite draws GeoJSON you provide.",
    "Commercial support and built-in PDF export suit teams that send reports to clients.",
  ],
  checked: "2026-12-24",
};
