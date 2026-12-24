import type { Library } from "@/lib/comparisons/types";

export const library: Library = {
  slug: "fusioncharts",
  name: "FusionCharts",
  tagline: "Commercial JavaScript charts and maps",
  website: "https://www.fusioncharts.com/",
  repo: "https://github.com/fusioncharts/fusioncharts-dist",
  summary:
    "FusionCharts is a commercial JavaScript charting library that draws mostly in SVG. Its npm package carries gauges and Gantt charts beside the standard types, and its map collection holds over 2,000 maps. It suits teams that want a wide range of charts from one vendor, under one paid license with support.",
  facts: {
    licence: {
      value: "Commercial",
      note: "The npm package names no open-source license and points to the FusionCharts purchase page.",
      sources: [
        { name: "npm: fusioncharts", url: "https://www.npmjs.com/package/fusioncharts" },
        { name: "FusionCharts: plans and pricing", url: "https://cart.fusioncharts.com/" },
      ],
    },
    cost: {
      value: "Paid license",
      note: "Plans and prices are on its pricing page. A 14-day trial is free.",
      sources: [
        { name: "FusionCharts: plans and pricing", url: "https://cart.fusioncharts.com/" },
        { name: "FusionCharts: 14-day trial", url: "https://resources.fusioncharts.com/download-14-days-trial/" },
      ],
    },
    rendering: {
      value: "SVG; Canvas for some large-data charts",
      note: "The zoom scatter chart draws on Canvas so it can handle more than a million points.",
      sources: [
        { name: "npm: fusioncharts README", url: "https://www.npmjs.com/package/fusioncharts" },
        { name: "FusionCharts docs: zoom scatter chart", url: "https://www.fusioncharts.com/dev/chart-guide/standard-charts/zoom-scatter-chart" },
      ],
    },
    chartTypes: {
      value: "100+",
      note: "As listed on its website; the chart list in its developer docs says 95+.",
      sources: [
        { name: "FusionCharts: charts", url: "https://www.fusioncharts.com/charts" },
        { name: "FusionCharts docs: list of charts", url: "https://www.fusioncharts.com/dev/chart-guide/list-of-charts" },
      ],
    },
    maps: {
      value: "Built in, 2,000+ maps",
      note: "The npm package ships the world and USA maps, and the rest come in the fusionmaps package.",
      sources: [
        { name: "FusionCharts: maps", url: "https://www.fusioncharts.com/maps" },
        { name: "npm: fusionmaps", url: "https://www.npmjs.com/package/fusionmaps" },
      ],
    },
    stock: {
      value: "Built in (FusionTime)",
      note: "FusionTime draws candlestick and OHLC charts with a time navigator, and ships in the fusioncharts package.",
      sources: [
        { name: "FusionCharts docs: FusionTime time navigator", url: "https://www.fusioncharts.com/dev/fusiontime/fusiontime-component/time-navigator" },
        { name: "FusionCharts docs: FusionTime release notes", url: "https://www.fusioncharts.com/dev/fusiontime/release-notes" },
      ],
    },
    gantt: {
      value: "Built in (FusionWidgets)",
      note: "The Gantt chart supports milestones and connectors between tasks.",
      sources: [{ name: "FusionCharts docs: Gantt chart", url: "https://www.fusioncharts.com/dev/chart-guide/standard-charts/gantt-chart" }],
    },
    gauges: {
      value: "Built in (FusionWidgets)",
      note: "FusionWidgets includes angular gauges and bullet graphs, among other single-value charts.",
      sources: [{ name: "FusionCharts docs: list of charts", url: "https://www.fusioncharts.com/dev/chart-guide/list-of-charts" }],
    },
    frameworks: {
      value: "React, Angular, Vue, Svelte and 6 more",
      note: "Its integrations page also lists React Native and Flutter among its front-end wrappers.",
      sources: [
        { name: "FusionCharts: integrations", url: "https://www.fusioncharts.com/integrations/" },
        { name: "npm: react-fusioncharts", url: "https://www.npmjs.com/package/react-fusioncharts" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package, so @types/fusioncharts is deprecated.",
      sources: [
        { name: "npm: @types/fusioncharts", url: "https://www.npmjs.com/package/@types/fusioncharts" },
        { name: "GitHub: fusioncharts-dist", url: "https://github.com/fusioncharts/fusioncharts-dist" },
      ],
    },
    accessibility: {
      value: "Accessibility extension, in beta",
      note: "It adds keyboard navigation and screen-reader text to 40 chart types.",
      sources: [
        { name: "FusionCharts: accessibility extension", url: "https://www.fusioncharts.com/extensions/accessibility" },
        { name: "FusionCharts: accessibility usage guide", url: "https://www.fusioncharts.com/extensions/accessibility/usage-guide" },
      ],
    },
    export: {
      value: "PNG, JPG, SVG, PDF, XLSX, CSV built in",
      note: "Charts export as images or PDF and their data as XLSX or CSV, in the browser or through an export server.",
      sources: [
        {
          name: "FusionCharts docs: configuring export",
          url: "https://www.fusioncharts.com/dev/exporting-charts/using-fc-export-server/configuring-the-export-feature",
        },
      ],
    },
    size: {
      value: "767 KB min+gzip",
      note: "The whole fusioncharts 4.3.0 main entry, measured by bundlejs.",
      sources: [
        { name: "bundlejs: fusioncharts size", url: "https://bundlejs.com/?q=fusioncharts" },
        { name: "npm: fusioncharts", url: "https://www.npmjs.com/package/fusioncharts" },
      ],
    },
  },
  strengths: [
    "Gauges and Gantt charts ship in the same npm package as the standard chart types.",
    "Its map collection holds over 2,000 maps, licensed under the same plans as the charts.",
    "Export to PDF and XLSX is built in, beside image formats.",
    "Paid plans include technical support and a year of updates.",
  ],
  fusionFits: [],
  checked: "2026-12-24",
};
