import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = { name: "Plotly docs: JavaScript charts", url: "https://plotly.com/javascript/" };
const REPO = { name: "GitHub: plotly/plotly.js", url: "https://github.com/plotly/plotly.js" };
const NPM = { name: "npm: plotly.js", url: "https://www.npmjs.com/package/plotly.js" };
const V4 = { name: "Plotly docs: what's new in v4", url: "https://plotly.com/javascript/guides/whats-new-in-v4/" };
const CHANGELOG = { name: "GitHub: plotly.js changelog", url: "https://github.com/plotly/plotly.js/blob/main/CHANGELOG.md" };

export const library: LibraryEntry = {
  slug: "plotly",
  name: "Plotly.js",
  tagline: "Scientific and 3D charts for the web",
  kind: "open",
  website: "https://plotly.com/javascript/",
  repo: "https://github.com/plotly/plotly.js",
  logo: "/brand/libraries/plotly.webp",
  intro:
    "We compare FusionCharts with Plotly.js. Although Plotly.js is open source and FusionCharts is commercial, both are mature libraries with a wide range of charts, and they differ in ways that matter when you choose. Plotly.js is known for scientific and 3D charts, while FusionCharts is known for business dashboards and maps.",
  packages: { npm: ["plotly.js", "plotly.js-dist-min", "plotly.js-dist"], github: "plotly/plotly.js" },
  changelog: "https://github.com/plotly/plotly.js/blob/main/CHANGELOG.md",
  statNotes: {
    downloads: "Adds up plotly.js and its two ready-to-use bundles.",
  },
  facts: {
    licence: {
      value: "MIT",
      sources: [REPO, NPM],
    },
    cost: {
      value: "Free",
      note: "Plotly describes plotly.js as free and open source.",
      sources: [DOCS, REPO],
    },
    support: {
      value: "Community forum and Stack Overflow",
      note: "Its README points to the Plotly community forum and Stack Overflow for help.",
      sources: [REPO, { name: "Plotly community forum: plotly.js", url: "https://community.plotly.com/c/plotly-js" }],
    },
    extendedSupport: {
      value: "No published plan for plotly.js",
      note: "Plotly sells support with response-time targets for Dash Enterprise, its paid app platform.",
      sources: [{ name: "Dash docs: Dash Enterprise support", url: "https://dash.plotly.com/dash-enterprise/support" }, REPO],
    },
    securityFixes: {
      value: "Published policy and patch releases",
      note: "Reports go to a dedicated security email address, and fixes usually ship as patch releases.",
      sources: [{ name: "GitHub: plotly.js security policy", url: "https://github.com/plotly/plotly.js/blob/main/SECURITY.md" }],
    },
    consulting: {
      value: "Consulting from Plotly",
      note: "Its README invites teams to contact Plotly for plotly.js consulting and feature additions.",
      sources: [REPO, { name: "Plotly: professional services", url: "https://plotly.com/products/consulting-and-oem/" }],
    },
    rendering: {
      value: "SVG and WebGL",
      note: "Most charts draw in SVG, while 3D charts and the faster gl traces use WebGL.",
      sources: [DOCS],
    },
    chartTypes: {
      value: "40+",
      note: "As listed in its docs, which say it ships with over 40 chart types.",
      sources: [DOCS],
    },
    maps: {
      value: "Built in",
      note: "It ships SVG maps, and its tile maps run on MapLibre.",
      sources: [{ name: "Plotly docs: maps", url: "https://plotly.com/javascript/maps/" }, V4],
    },
    stock: {
      value: "Candlestick and OHLC built in",
      note: "Candlestick charts come with a range slider for moving through time.",
      sources: [
        { name: "Plotly docs: candlestick charts", url: "https://plotly.com/javascript/candlestick-charts/" },
        { name: "Plotly docs: OHLC charts", url: "https://plotly.com/javascript/ohlc-charts/" },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its JavaScript chart list has no Gantt chart.",
      sources: [DOCS],
    },
    gauges: {
      value: "Built in",
      note: "The indicator trace draws gauges with a number display.",
      sources: [{ name: "Plotly docs: gauge charts", url: "https://plotly.com/javascript/gauge-charts/" }],
    },
    frameworks: {
      value: "React and Angular",
      note: "Plotly publishes react-plotly.js and angular-plotly.js, while Vue wrappers such as vue-plotly come from the community.",
      sources: [
        { name: "Plotly docs: React", url: "https://plotly.com/javascript/react/" },
        { name: "GitHub: plotly/angular-plotly.js", url: "https://github.com/plotly/angular-plotly.js" },
        { name: "npm: vue-plotly", url: "https://www.npmjs.com/package/vue-plotly" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Plotly.js has shipped its own type definitions since version 4.",
      sources: [V4, CHANGELOG],
    },
    accessibility: {
      value: "Keyboard access to the toolbar",
      note: "Since version 3.1, the Tab key moves through the toolbar buttons.",
      sources: [CHANGELOG, { name: "GitHub: plotly.js pull request 7492", url: "https://github.com/plotly/plotly.js/pull/7492" }],
    },
    export: {
      value: "PNG and SVG built in",
      note: "Its image functions also save JPEG and WebP.",
      sources: [{ name: "Plotly docs: static image export", url: "https://plotly.com/javascript/static-image-export/" }],
    },
    since: {
      value: "2015",
      note: "Plotly released version 1.0 as fully open source in November 2015.",
      sources: [CHANGELOG, { name: "npm: plotly.js versions", url: "https://www.npmjs.com/package/plotly.js?activeTab=versions" }],
    },
    maker: {
      value: "Plotly, Inc.",
      note: "Plotly, a company based in Montreal, maintains it with help from community contributors.",
      sources: [REPO, { name: "Wikipedia: Plotly", url: "https://en.wikipedia.org/wiki/Plotly" }],
    },
    largeData: {
      value: "WebGL, shown with 1 million points",
      note: "Its docs show a scattergl chart drawing a million points with WebGL.",
      sources: [{ name: "Plotly docs: WebGL vs SVG", url: "https://plotly.com/javascript/webgl-vs-svg/" }, DOCS],
    },
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole plotly.js-dist-min 4.4.0 package, and Plotly also publishes smaller partial bundles.",
      sources: [
        { name: "bundlejs: plotly.js-dist-min size", url: "https://bundlejs.com/?q=plotly.js-dist-min" },
        { name: "GitHub: plotly.js bundles", url: "https://github.com/plotly/plotly.js/blob/main/dist/README.md" },
      ],
    },
    hosting: {
      value: "Self-hosted; two defaults reach Plotly",
      note: "Geo charts fetch map files from Plotly's CDN by default, and a toolbar button can upload a chart to Plotly Cloud after you confirm.",
      sources: [
        { name: "GitHub: plotly.js config options", url: "https://github.com/plotly/plotly.js/blob/main/src/plot_api/plot_config.js" },
        CHANGELOG,
      ],
    },
  },
  strengths: [
    "It covers scientific charts, such as contour and ternary plots, out of the box.",
    "Its 3D charts render with WebGL on the GPU, so they stay quick to explore.",
    "Charts are plain JSON, and Plotly's Python and R libraries draw with it too.",
    "It is free and open source under the MIT license.",
  ],
  fusionFits: [
    "Teams that need Gantt charts get them built in with FusionCharts.",
    "FusionCharts comes with 2,000+ maps as its makers count them, which helps teams that chart many regions.",
    "Built-in export to PDF and spreadsheets, plus commercial support, suits teams that send reports to clients.",
  ],
  checked: "2026-12-24",
};
