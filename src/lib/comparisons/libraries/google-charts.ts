import type { Library } from "@/lib/comparisons/types";

const HOME = { name: "Google Charts: overview", url: "https://developers.google.com/chart" };
const FAQ = { name: "Google Charts: FAQ", url: "https://developers.google.com/chart/interactive/faq" };
const GALLERY = { name: "Google Charts: chart gallery", url: "https://developers.google.com/chart/interactive/docs/gallery" };

export const library: Library = {
  slug: "google-charts",
  name: "Google Charts",
  tagline: "Free hosted charts from Google",
  website: "https://developers.google.com/chart",
  summary:
    "Google Charts is a free charting service whose code loads from Google's servers. Charts are drawn from a data table with plain JavaScript. It suits sites that want common charts quickly and are happy to load code from Google.",
  facts: {
    licence: {
      value: "Google terms of service",
      note: "Use falls under Google's chart terms and the Google APIs Terms of Service, which don't allow hosting the code yourself.",
      sources: [{ name: "Google Charts: terms", url: "https://developers.google.com/chart/terms" }, FAQ],
    },
    cost: {
      value: "Free",
      note: "Google calls the chart tools completely free, and its FAQ says commercial use is allowed.",
      sources: [HOME, FAQ],
    },
    rendering: {
      value: "SVG",
      note: "Google describes the charts as HTML5 and SVG, with VML kept for very old Internet Explorer.",
      sources: [HOME, GALLERY],
    },
    chartTypes: {
      value: "29 in its gallery",
      note: "As listed in its docs' chart gallery, which also counts variants such as donut and waterfall.",
      sources: [GALLERY],
    },
    maps: {
      value: "Built in (GeoChart)",
      note: "A separate Map chart uses Google Maps and needs your own API key.",
      sources: [
        { name: "Google Charts: GeoChart", url: "https://developers.google.com/chart/interactive/docs/gallery/geochart" },
        { name: "Google Charts: Map chart", url: "https://developers.google.com/chart/interactive/docs/gallery/map" },
      ],
    },
    stock: {
      value: "Candlestick chart built in",
      note: "An annotation chart adds an interactive time series with a zoom range selector.",
      sources: [
        { name: "Google Charts: candlestick chart", url: "https://developers.google.com/chart/interactive/docs/gallery/candlestickchart" },
        { name: "Google Charts: annotation chart", url: "https://developers.google.com/chart/interactive/docs/gallery/annotationchart" },
      ],
    },
    gantt: {
      value: "Built in",
      sources: [{ name: "Google Charts: Gantt chart", url: "https://developers.google.com/chart/interactive/docs/gallery/ganttchart" }],
    },
    gauges: {
      value: "Built in",
      sources: [{ name: "Google Charts: gauge", url: "https://developers.google.com/chart/interactive/docs/gallery/gauge" }],
    },
    frameworks: {
      value: "None from its makers",
      note: "Its docs use plain JavaScript, and community wrappers include react-google-charts.",
      sources: [
        { name: "Google Charts: quick start", url: "https://developers.google.com/chart/interactive/docs/quick_start" },
        { name: "npm: react-google-charts", url: "https://www.npmjs.com/package/react-google-charts" },
      ],
    },
    typescript: {
      value: "Via @types/google.visualization",
      note: "The community DefinitelyTyped project maintains the types.",
      sources: [{ name: "npm: @types/google.visualization", url: "https://www.npmjs.com/package/@types/google.visualization" }],
    },
    accessibility: {
      value: "ARIA tags and a screen reader table",
      note: "Its release notes describe ARIA tags and a hidden data table that screen readers can read.",
      sources: [{ name: "Google Charts: release notes", url: "https://developers.google.com/chart/interactive/docs/release_notes" }],
    },
    export: {
      value: "PNG via getImageURI",
      note: "Google's docs say this works for core charts and geocharts.",
      sources: [{ name: "Google Charts: printing PNG charts", url: "https://developers.google.com/chart/interactive/docs/printing" }],
    },
    size: {
      value: "Loads from Google's servers",
      note: "Pages load loader.js from Google, and its terms don't allow self-hosting, so there is no npm package to measure.",
      sources: [FAQ],
    },
  },
  strengths: [
    "It is free to use, including in commercial products.",
    "Gantt charts and gauges come built in.",
    "Its GeoChart draws country and region maps without extra packages.",
    "There is nothing to install, because the code loads from Google's servers.",
  ],
  fusionFits: [
    "FusionCharts publishes official wrappers for popular frameworks such as React and Vue.",
    "FusionCharts adds built-in export to PDF and spreadsheets.",
    "Commercial support from FusionCharts suits teams that need a vendor to answer for their charts.",
  ],
  checked: "2026-12-24",
};
