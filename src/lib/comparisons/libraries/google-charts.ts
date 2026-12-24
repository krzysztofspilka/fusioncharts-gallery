import type { LibraryEntry } from "@/lib/comparisons/types";

const HOME = { name: "Google Charts: overview", url: "https://developers.google.com/chart" };
const DOCS = { name: "Google Charts: using Google Charts", url: "https://developers.google.com/chart/interactive/docs" };
const FAQ = { name: "Google Charts: FAQ", url: "https://developers.google.com/chart/interactive/faq" };
const GALLERY = { name: "Google Charts: chart gallery", url: "https://developers.google.com/chart/interactive/docs/gallery" };
const RELEASE_NOTES = { name: "Google Charts: release notes", url: "https://developers.google.com/chart/interactive/docs/release_notes" };
const LOAD_LIBS = { name: "Google Charts: load the libraries", url: "https://developers.google.com/chart/interactive/docs/basic_load_libs" };
const TERMS = { name: "Google Charts: terms", url: "https://developers.google.com/chart/terms" };
const SUPPORT = { name: "Google Charts: support", url: "https://developers.google.com/chart/interactive/support" };

export const library: LibraryEntry = {
  slug: "google-charts",
  name: "Google Charts",
  tagline: "Free hosted charts from Google",
  kind: "open",
  website: "https://developers.google.com/chart",
  logo: "/brand/libraries/google-charts.webp",
  intro:
    "We compare FusionCharts with Google Charts. Although Google Charts is free and FusionCharts is commercial, both include gauges and Gantt charts, and they differ in ways that matter when you choose. Google Charts is known for free charts that load from Google, while FusionCharts is known for business dashboards that you host yourself.",
  packages: {},
  changelog: "https://developers.google.com/chart/interactive/docs/release_notes",
  statFacts: {
    downloads: {
      value: "Loads from Google, not npm",
      note: "Its terms require loading the code from Google's servers, so there is no package to count.",
      sources: [FAQ, LOAD_LIBS],
    },
    releases: {
      value: "Numbered versions, served by Google",
      note: "Its release notes list each version, and a page can load the current one or keep a frozen older one.",
      sources: [RELEASE_NOTES, LOAD_LIBS],
    },
  },
  facts: {
    licence: {
      value: "Google terms of service",
      note: "Use falls under Google's chart terms and the Google APIs Terms of Service, which don't allow hosting the code yourself.",
      sources: [TERMS, FAQ],
    },
    cost: {
      value: "Free",
      note: "Google calls the chart tools completely free, and its FAQ says commercial use is allowed.",
      sources: [HOME, FAQ],
    },
    support: {
      value: "Community discussion group",
      note: "Its FAQ sends questions to the Google Visualization API group, where Google's team also takes part.",
      sources: [FAQ, { name: "Google Groups: Google Visualization API", url: "https://groups.google.com/g/google-visualization-api" }],
    },
    extendedSupport: {
      value: "Not offered by Google",
      note: "Its support page lists the community forum and the issue tracker, both free.",
      sources: [SUPPORT],
    },
    securityFixes: {
      value: "Updates served by Google",
      note: "Pages on the current version get each new release, and Google may retire frozen versions with security concerns.",
      sources: [LOAD_LIBS, RELEASE_NOTES, { name: "Google Charts: security and privacy", url: "https://developers.google.com/chart/interactive/docs/security_privacy" }],
    },
    consulting: {
      value: "Not offered by Google",
      note: "Google offers a free quickstart and chart gallery in its documentation instead.",
      sources: [SUPPORT, DOCS],
    },
    rendering: {
      value: "SVG",
      note: "Its docs say charts render with HTML5 and SVG, and the overview adds that no plugins are needed.",
      sources: [DOCS, HOME],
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
      sources: [RELEASE_NOTES],
    },
    export: {
      value: "PNG via getImageURI",
      note: "Google's docs say this works for core charts and geocharts.",
      sources: [{ name: "Google Charts: printing PNG charts", url: "https://developers.google.com/chart/interactive/docs/printing" }],
    },
    since: {
      value: "2008",
      note: "Google introduced it as the Google Visualization API in March 2008.",
      sources: [
        { name: "Google for Developers blog: introducing the Visualization API", url: "https://developers.googleblog.com/introducing-the-google-visualization-api/" },
        RELEASE_NOTES,
      ],
    },
    maker: {
      value: "Google",
      note: "Google builds it and serves its code and docs.",
      sources: [HOME, FAQ],
    },
    largeData: {
      value: "Not documented",
      note: "Its docs describe no large-data mode, and charts draw in SVG in the browser.",
      sources: [DOCS, GALLERY],
    },
    size: {
      value: "Loads from Google's servers",
      note: "Pages load loader.js from Google, and its terms don't allow self-hosting, so there is no npm package to measure.",
      sources: [FAQ, LOAD_LIBS],
    },
    hosting: {
      value: "Code must load from Google",
      note: "Its terms don't allow hosting the code yourself, while core charts keep their data in the browser.",
      sources: [FAQ, { name: "Google Charts: bar chart data policy", url: "https://developers.google.com/chart/interactive/docs/gallery/barchart" }],
    },
  },
  strengths: [
    "It is free to use, including in commercial products.",
    "Gantt charts and gauges come built in.",
    "Its GeoChart draws country and region maps without extra packages.",
    "There is nothing to install, because the code loads from Google's servers.",
  ],
  fusionFits: [
    "FusionCharts installs from npm, so teams can serve it from their own servers.",
    "FusionCharts exports to PDF and spreadsheets, beyond the PNG images Google Charts makes.",
    "FusionCharts publishes official wrappers for React and Vue, and its paid plans include technical support.",
  ],
  checked: "2026-12-24",
};
