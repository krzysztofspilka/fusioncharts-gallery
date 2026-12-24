import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "chart-js",
  name: "Chart.js",
  tagline: "Free, open-source charts on canvas",
  website: "https://www.chartjs.org/",
  repo: "https://github.com/chartjs/Chart.js",
  summary:
    "Chart.js is a free, MIT-licensed JavaScript library that draws charts on HTML canvas. It covers eight common chart types with animation and a compact API. It suits teams that need standard charts quickly and at no cost.",
  facts: {
    licence: {
      value: "MIT",
      sources: [
        { name: "GitHub: Chart.js license", url: "https://github.com/chartjs/Chart.js/blob/master/LICENSE.md" },
        { name: "npm: chart.js", url: "https://www.npmjs.com/package/chart.js" },
      ],
    },
    cost: {
      value: "Free",
      note: "The MIT license allows commercial use at no cost.",
      sources: [{ name: "GitHub: Chart.js license", url: "https://github.com/chartjs/Chart.js/blob/master/LICENSE.md" }],
    },
    rendering: {
      value: "Canvas",
      sources: [
        { name: "Chart.js: home page", url: "https://www.chartjs.org/" },
        { name: "Chart.js docs: accessibility", url: "https://www.chartjs.org/docs/latest/general/accessibility.html" },
      ],
    },
    chartTypes: {
      value: "8",
      note: "As listed on its home page; types can be mixed in one chart.",
      sources: [{ name: "Chart.js: home page", url: "https://www.chartjs.org/" }],
    },
    maps: {
      value: "Not included",
      note: "The community plugin chartjs-chart-geo adds map charts.",
      sources: [
        { name: "GitHub: awesome Chart.js", url: "https://github.com/chartjs/awesome" },
        { name: "npm: chartjs-chart-geo", url: "https://www.npmjs.com/package/chartjs-chart-geo" },
      ],
    },
    stock: {
      value: "Plugin (chartjs-chart-financial)",
      note: "The Chart.js team's plugin adds candlestick and OHLC charts; its latest release is 0.2.1.",
      sources: [
        { name: "GitHub: chartjs-chart-financial", url: "https://github.com/chartjs/chartjs-chart-financial" },
        { name: "npm: chartjs-chart-financial", url: "https://www.npmjs.com/package/chartjs-chart-financial" },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its docs list no Gantt chart type.",
      sources: [
        { name: "Chart.js docs", url: "https://www.chartjs.org/docs/latest/" },
        { name: "GitHub: awesome Chart.js", url: "https://github.com/chartjs/awesome" },
      ],
    },
    gauges: {
      value: "Not included",
      note: "Its docs list no gauge chart type.",
      sources: [
        { name: "Chart.js docs", url: "https://www.chartjs.org/docs/latest/" },
        { name: "GitHub: awesome Chart.js", url: "https://github.com/chartjs/awesome" },
      ],
    },
    frameworks: {
      value: "None from its makers",
      note: "Its docs point to community wrappers such as react-chartjs-2 and vue-chartjs.",
      sources: [
        { name: "Chart.js docs: integration", url: "https://www.chartjs.org/docs/latest/getting-started/integration.html" },
        { name: "GitHub: awesome Chart.js", url: "https://github.com/chartjs/awesome" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the chart.js package.",
      sources: [{ name: "npm: chart.js", url: "https://www.npmjs.com/package/chart.js" }],
    },
    accessibility: {
      value: "Left to you",
      note: "Charts draw on a canvas, so its docs advise adding ARIA attributes and fallback text yourself.",
      sources: [{ name: "Chart.js docs: accessibility", url: "https://www.chartjs.org/docs/latest/general/accessibility.html" }],
    },
    export: {
      value: "PNG or JPEG through the API",
      note: "The toBase64Image() method returns the canvas as an image; there is no export menu.",
      sources: [{ name: "Chart.js docs: API", url: "https://www.chartjs.org/docs/latest/developers/api.html" }],
    },
    size: {
      value: "75 KB min+gzip",
      note: "The whole chart.js 4.6.3 package, measured by bundlejs; it is tree-shakeable, so registering only what you use can cut it.",
      sources: [
        { name: "bundlejs: chart.js size", url: "https://bundlejs.com/?q=chart.js" },
        { name: "Chart.js docs: integration", url: "https://www.chartjs.org/docs/latest/getting-started/integration.html" },
      ],
    },
  },
  strengths: [
    "It is free for any use under the MIT license.",
    "The whole library is about 75 KB min+gzip, and it is tree-shakeable.",
    "Canvas rendering keeps it quick across modern browsers.",
    "A community list of plugins adds chart types such as maps and financial charts.",
  ],
  fusionFits: [
    "FusionCharts ships gauges and Gantt charts, which Chart.js does not include.",
    "FusionCharts has a collection of over 2,000 maps, while Chart.js maps come from a community plugin.",
    "FusionCharts exports to PDF and XLSX without extra code, while Chart.js returns an image through its API.",
  ],
  checked: "2026-12-24",
};
