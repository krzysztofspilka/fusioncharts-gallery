import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = { name: "Chart.js docs: introduction", url: "https://www.chartjs.org/docs/latest/" };
const README = { name: "GitHub: Chart.js README", url: "https://github.com/chartjs/Chart.js" };
const NPM = { name: "npm: chart.js", url: "https://www.npmjs.com/package/chart.js" };
const LICENSE = { name: "GitHub: Chart.js license", url: "https://github.com/chartjs/Chart.js/blob/master/LICENSE.md" };
const AWESOME = { name: "GitHub: awesome Chart.js", url: "https://github.com/chartjs/awesome" };
const WIKIPEDIA = { name: "Wikipedia: Chart.js", url: "https://en.wikipedia.org/wiki/Chart.js" };
const SECURITY = { name: "GitHub: Chart.js security", url: "https://github.com/chartjs/Chart.js/security" };
const CONTRIBUTING = { name: "Chart.js docs: contributing", url: "https://www.chartjs.org/docs/latest/developers/contributing.html" };

export const library: LibraryEntry = {
  slug: "chart-js",
  name: "Chart.js",
  tagline: "Free, open-source charts on canvas",
  kind: "open",
  website: "https://www.chartjs.org/",
  repo: "https://github.com/chartjs/Chart.js",
  logo: "/brand/libraries/chart-js.webp",
  intro:
    "We compare FusionCharts with Chart.js. Although Chart.js is open source and FusionCharts is commercial, both are mature and widely used, and they differ in ways that matter when you choose. Chart.js is a popular free choice for everyday charts, while FusionCharts offers more ready-made chart types along with maps.",
  packages: { npm: ["chart.js"], github: "chartjs/Chart.js" },
  changelog: "https://github.com/chartjs/Chart.js/releases",
  facts: {
    licence: {
      value: "MIT",
      sources: [LICENSE, NPM],
    },
    cost: {
      value: "Free",
      note: "The MIT license allows commercial use at no cost.",
      sources: [LICENSE],
    },
    support: {
      value: "Community on Discord and Stack Overflow",
      note: "Its docs say maintainers and users also talk on GitHub Discussions.",
      sources: [DOCS, README],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Help comes from its community, and its README sends support questions to Stack Overflow.",
      sources: [README, DOCS],
    },
    securityFixes: {
      value: "No published security policy",
      note: "Its contributing guide sends bug reports to GitHub issues.",
      sources: [SECURITY, CONTRIBUTING],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its docs say an open-source community develops and maintains it.",
      sources: [DOCS, README],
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
      sources: [AWESOME, { name: "npm: chartjs-chart-geo", url: "https://www.npmjs.com/package/chartjs-chart-geo" }],
    },
    stock: {
      value: "Plugin (chartjs-chart-financial)",
      note: "The Chart.js team's plugin adds candlestick and OHLC charts.",
      sources: [
        { name: "GitHub: chartjs-chart-financial", url: "https://github.com/chartjs/chartjs-chart-financial" },
        { name: "npm: chartjs-chart-financial", url: "https://www.npmjs.com/package/chartjs-chart-financial" },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its docs list no Gantt chart type.",
      sources: [DOCS, AWESOME],
    },
    gauges: {
      value: "Not included",
      note: "Its docs list no gauge chart type.",
      sources: [DOCS, AWESOME],
    },
    frameworks: {
      value: "None from its makers",
      note: "Its docs point to community wrappers such as react-chartjs-2 and vue-chartjs.",
      sources: [{ name: "Chart.js docs: integration", url: "https://www.chartjs.org/docs/latest/getting-started/integration.html" }, AWESOME],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the chart.js package.",
      sources: [NPM],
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
    since: {
      value: "2013",
      note: "Nick Downie created and announced it in 2013.",
      sources: [DOCS, WIKIPEDIA],
    },
    maker: {
      value: "Open-source community",
      note: "Its docs say the community actively develops and maintains it.",
      sources: [DOCS, WIKIPEDIA],
    },
    largeData: {
      value: "Canvas, with data decimation",
      note: "Its docs call it well suited to large datasets, and decimation samples data before drawing.",
      sources: [
        DOCS,
        { name: "Chart.js docs: performance", url: "https://www.chartjs.org/docs/latest/general/performance.html" },
        { name: "Chart.js docs: decimation", url: "https://www.chartjs.org/docs/latest/configuration/decimation.html" },
      ],
    },
    size: {
      value: "75 KB min+gzip",
      note: "The whole chart.js 4.6.3 package, measured by bundlejs; it is tree-shakeable, so registering only what you use can cut it.",
      sources: [
        { name: "bundlejs: chart.js size", url: "https://bundlejs.com/?q=chart.js" },
        { name: "Chart.js docs: integration", url: "https://www.chartjs.org/docs/latest/getting-started/integration.html" },
      ],
    },
    hosting: {
      value: "Runs in your app",
      note: "It installs from npm into your own bundle, and its docs list CDN copies as an option.",
      sources: [{ name: "Chart.js docs: installation", url: "https://www.chartjs.org/docs/latest/getting-started/installation.html" }, NPM],
    },
  },
  strengths: [
    "It is free for any use under the MIT license.",
    "The whole library is about 75 KB min+gzip, and it is tree-shakeable.",
    "Canvas rendering keeps it quick, even with large datasets.",
    "A community list of plugins adds chart types such as maps and financial charts.",
  ],
  fusionFits: [
    "FusionCharts ships gauges and Gantt charts, which Chart.js does not include.",
    "FusionCharts has a collection of over 2,000 maps, while Chart.js maps come from a community plugin.",
    "FusionCharts exports to PDF and XLSX without extra code, while Chart.js returns an image through its API.",
  ],
  checked: "2026-12-24",
};
