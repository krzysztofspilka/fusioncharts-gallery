import type { LibraryEntry } from "@/lib/comparisons/types";

const API = { name: "Recharts docs: API", url: "https://recharts.github.io/en-US/api" };
const EXAMPLES = { name: "Recharts docs: examples", url: "https://recharts.github.io/en-US/examples" };
const REPO = { name: "GitHub: recharts/recharts", url: "https://github.com/recharts/recharts" };
const NPM = { name: "npm: recharts", url: "https://www.npmjs.com/package/recharts" };
const ISSUES = { name: "GitHub: Recharts issues", url: "https://github.com/recharts/recharts/issues" };
const DISCUSSIONS = { name: "GitHub: Recharts discussions", url: "https://github.com/recharts/recharts/discussions" };
const SECURITY = { name: "GitHub: Recharts security", url: "https://github.com/recharts/recharts/security" };

export const library: LibraryEntry = {
  slug: "recharts",
  name: "Recharts",
  tagline: "React chart components built on D3",
  kind: "open",
  website: "https://recharts.github.io/",
  repo: "https://github.com/recharts/recharts",
  logo: "/brand/libraries/recharts.webp",
  logoWide: true,
  intro:
    "We compare FusionCharts with Recharts. Although Recharts is open source and FusionCharts is commercial, both work well in React apps, and they differ in ways that matter when you choose. Recharts is made for React, with charts written as JSX components, while FusionCharts works across several frameworks and adds maps.",
  packages: { npm: ["recharts"], github: "recharts/recharts" },
  changelog: "https://github.com/recharts/recharts/releases",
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
    support: {
      value: "Community on GitHub",
      note: "Questions and bug reports go to its GitHub issues and discussions.",
      sources: [ISSUES, DISCUSSIONS],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Its maintainers take questions and bug reports in GitHub issues and discussions.",
      sources: [ISSUES, DISCUSSIONS],
    },
    securityFixes: {
      value: "Private reporting on GitHub",
      note: "Its GitHub security tab has a form to report a vulnerability privately.",
      sources: [SECURITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "A team of open-source maintainers runs it in the recharts GitHub organization.",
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
      note: "Its API has no Gantt chart, though a bar chart example draws a timeline.",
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
    since: {
      value: "2015",
      note: "Its first npm release came in August 2015, and its changelog runs from early 2016.",
      sources: [
        { name: "npm: recharts versions", url: "https://www.npmjs.com/package/recharts?activeTab=versions" },
        { name: "GitHub: Recharts changelog", url: "https://github.com/recharts/recharts/blob/main/CHANGELOG.md" },
      ],
    },
    maker: {
      value: "Open-source maintainers",
      note: "A team of maintainers runs it in the recharts GitHub organization.",
      sources: [REPO, NPM],
    },
    largeData: {
      value: "SVG, with a performance guide",
      note: "Its guide shows how to keep charts with large datasets fast in React.",
      sources: [{ name: "Recharts docs: performance", url: "https://recharts.github.io/en-US/guide/performance/" }, REPO],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole recharts 3.11.3 package, so no size is given.",
      sources: [{ name: "bundlejs: recharts size", url: "https://bundlejs.com/?q=recharts" }, NPM],
    },
    hosting: {
      value: "Runs in your app",
      note: "It installs from npm and renders charts inside your React app.",
      sources: [{ name: "Recharts docs: installation", url: "https://recharts.github.io/en-US/guide/installation/" }, NPM],
    },
  },
  strengths: [
    "Charts are written as JSX components, so they fit naturally into React code.",
    "Keyboard navigation and screen reader support are on by default.",
    "Custom shapes let you redraw bars and other marks, as its candlestick example shows.",
    "It is free and open source under the MIT license.",
  ],
  fusionFits: [
    "FusionCharts includes maps and Gantt charts, which sit outside Recharts' component list.",
    "FusionCharts has built-in export, including PDF and spreadsheets.",
    "Teams outside React can use FusionCharts' official wrappers for Vue and Angular.",
  ],
  checked: "2026-12-24",
};
