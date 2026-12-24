import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "echarts",
  name: "Apache ECharts",
  tagline: "Open-source charts from Apache",
  website: "https://echarts.apache.org/",
  repo: "https://github.com/apache/echarts",
  summary:
    "Apache ECharts is an open-source JavaScript visualization library run by the Apache Software Foundation. It draws with Canvas or SVG and offers more than 20 chart types under the Apache 2.0 license. It suits teams that want rich, interactive charts without license fees.",
  facts: {
    licence: {
      value: "Apache 2.0",
      sources: [
        { name: "GitHub: Apache ECharts", url: "https://github.com/apache/echarts" },
        { name: "npm: echarts", url: "https://www.npmjs.com/package/echarts" },
      ],
    },
    cost: {
      value: "Free",
      note: "The Apache 2.0 license allows commercial use at no cost.",
      sources: [{ name: "GitHub: Apache ECharts", url: "https://github.com/apache/echarts" }],
    },
    rendering: {
      value: "Canvas or SVG; WebGL via ECharts GL",
      note: "The core library switches between Canvas and SVG, and the separate ECharts GL extension adds WebGL.",
      sources: [
        { name: "Apache ECharts: home page", url: "https://echarts.apache.org/en/index.html" },
        { name: "Apache ECharts: features", url: "https://echarts.apache.org/en/feature.html" },
      ],
    },
    chartTypes: {
      value: "20+",
      note: "As listed on its home page, along with a dozen components that combine with them.",
      sources: [{ name: "Apache ECharts: home page", url: "https://echarts.apache.org/en/index.html" }],
    },
    maps: {
      value: "Built in; you supply the map data",
      note: "The geo component and map series draw GeoJSON or SVG maps that you register; the package ships no map files.",
      sources: [
        { name: "ECharts docs: geo option", url: "https://echarts.apache.org/en/option.html#geo" },
        { name: "jsDelivr: echarts package files", url: "https://www.jsdelivr.com/package/npm/echarts" },
      ],
    },
    stock: {
      value: "Candlestick and data zoom built in",
      note: "A stock-style chart pairs the candlestick series with the dataZoom slider.",
      sources: [
        { name: "ECharts docs: candlestick series", url: "https://echarts.apache.org/en/option.html#series-candlestick" },
        { name: "ECharts docs: dataZoom slider", url: "https://echarts.apache.org/en/option.html#dataZoom-slider" },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its examples gallery builds a Gantt-style chart with the custom series.",
      sources: [{ name: "ECharts examples: Gantt chart of airport flights", url: "https://echarts.apache.org/examples/en/editor.html?c=custom-gantt-flight" }],
    },
    gauges: {
      value: "Built in",
      note: "The gauge series draws dial gauges.",
      sources: [{ name: "ECharts docs: gauge series", url: "https://echarts.apache.org/en/option.html#series-gauge" }],
    },
    frameworks: {
      value: "Vue (vue-echarts extension)",
      note: "Its README lists vue-echarts as an extension; React and Angular wrappers come from the community.",
      sources: [
        { name: "GitHub: Apache ECharts README", url: "https://github.com/apache/echarts" },
        { name: "npm: vue-echarts", url: "https://www.npmjs.com/package/vue-echarts" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the echarts package.",
      sources: [
        { name: "npm: echarts", url: "https://www.npmjs.com/package/echarts" },
        { name: "ECharts handbook: import", url: "https://echarts.apache.org/handbook/en/basics/import/" },
      ],
    },
    accessibility: {
      value: "ARIA descriptions and decal patterns",
      note: "The aria option writes a chart description for screen readers, and decals add patterns beside color.",
      sources: [{ name: "ECharts handbook: accessibility", url: "https://echarts.apache.org/handbook/en/best-practices/aria/" }],
    },
    export: {
      value: "PNG, JPG or SVG image",
      note: "The toolbox saveAsImage tool saves PNG or JPG from Canvas, or SVG from the SVG renderer.",
      sources: [{ name: "ECharts docs: toolbox saveAsImage", url: "https://echarts.apache.org/en/option.html#toolbox.feature.saveAsImage" }],
    },
    size: {
      value: "387 KB min+gzip",
      note: "The whole echarts 6.1.0 package, measured by bundlejs; importing only the charts you use can cut it.",
      sources: [
        { name: "bundlejs: echarts size", url: "https://bundlejs.com/?q=echarts" },
        { name: "ECharts handbook: import", url: "https://echarts.apache.org/handbook/en/basics/import/" },
      ],
    },
  },
  strengths: [
    "It is free for commercial use under the Apache 2.0 license, and the Apache Software Foundation runs the project.",
    "One setting switches a chart between Canvas and SVG rendering.",
    "Incremental rendering lets it draw millions of data points.",
    "Specialized series such as Sankey diagrams and gauges come in the core package.",
  ],
  fusionFits: [
    "FusionCharts comes with over 2,000 ready-made maps, while ECharts needs map data you find and register.",
    "FusionCharts includes a Gantt chart with milestones and task connectors, while ECharts builds Gantt-style views with its custom series.",
    "FusionCharts exports to PDF and XLSX, beyond the image formats the ECharts toolbox saves.",
  ],
  checked: "2026-12-24",
};
