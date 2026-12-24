import type { Library } from "@/lib/comparisons/types";

const API = { name: "Recharts docs: API", url: "https://recharts.github.io/en-US/api" };
const EXAMPLES = { name: "Recharts docs: examples", url: "https://recharts.github.io/en-US/examples" };
const REPO = { name: "GitHub: recharts/recharts", url: "https://github.com/recharts/recharts" };
const NPM = { name: "npm: recharts", url: "https://www.npmjs.com/package/recharts" };

export const library: Library = {
  slug: "recharts",
  name: "Recharts",
  tagline: "React chart components built on D3",
  website: "https://recharts.github.io/",
  repo: "https://github.com/recharts/recharts",
  summary:
    "Recharts is a free, open-source library of React chart components built with React and D3. You compose each chart in JSX from parts such as axes and tooltips. It suits React teams that want common business charts with little setup.",
  facts: {
    licence: {
      value: "MIT",
      sources: [REPO, NPM],
    },
    cost: {
      value: "Free",
      note: "The MIT license allows commercial use at no cost.",
      sources: [REPO],
    },
    rendering: {
      value: "SVG",
      note: "Its README describes native SVG support.",
      sources: [REPO],
    },
    chartTypes: {
      value: "12 chart components",
      note: "As listed in its API docs, where a composed chart can mix several series types.",
      sources: [API],
    },
    maps: {
      value: "Not included",
      note: "Its API docs list no map component.",
      sources: [API],
    },
    stock: {
      value: "Not included",
      note: "An example draws candlesticks from custom bars, but there is no stock chart type.",
      sources: [API, { name: "Recharts docs: candlestick example", url: "https://recharts.github.io/en-US/examples/Candlestick/" }],
    },
    gantt: {
      value: "Not included",
      note: "Its API has no gantt chart, though a bar chart example draws a timeline.",
      sources: [API, EXAMPLES],
    },
    gauges: {
      value: "Not included",
      note: "The closest example is a pie chart with a needle.",
      sources: [API, EXAMPLES],
    },
    frameworks: {
      value: "React (built for it)",
      note: "Recharts is a set of React components.",
      sources: [REPO],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package.",
      sources: [NPM, REPO],
    },
    accessibility: {
      value: "Keyboard and screen reader layer",
      note: "Since version 3 it is on by default, and arrow keys move a tooltip that screen readers announce.",
      sources: [
        { name: "Recharts wiki: accessibility", url: "https://github.com/recharts/recharts/wiki/Recharts-and-accessibility" },
        { name: "GitHub: Recharts 3.0 release", url: "https://github.com/recharts/recharts/releases/tag/v3.0.0" },
      ],
    },
    export: {
      value: "Not built in",
      note: "The community package recharts-to-png saves charts as images.",
      sources: [
        API,
        { name: "GitHub: Recharts issue 2975", url: "https://github.com/recharts/recharts/issues/2975" },
        { name: "npm: recharts-to-png", url: "https://www.npmjs.com/package/recharts-to-png" },
      ],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole recharts 3.11.3 package, so no size is given.",
      sources: [{ name: "bundlejs: recharts size", url: "https://bundlejs.com/?q=recharts" }, NPM],
    },
  },
  strengths: [
    "Charts are written as JSX components, so they fit naturally into React code.",
    "Keyboard navigation and screen reader support are on by default.",
    "Custom shapes let you redraw bars and other marks, as its candlestick example shows.",
    "It is free and open source under the MIT license.",
  ],
  fusionFits: [
    "FusionCharts includes maps and gantt charts, which Recharts doesn't offer.",
    "FusionCharts has built-in export, including PDF and spreadsheets.",
    "Teams outside React can use FusionCharts' official wrappers for Vue and Angular.",
  ],
  checked: "2026-12-24",
};
