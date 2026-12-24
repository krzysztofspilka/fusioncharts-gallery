import type { Library } from "@/lib/comparisons/types";

const DOCS = { name: "Plotly docs: JavaScript charts", url: "https://plotly.com/javascript/" };
const REPO = { name: "GitHub: plotly/plotly.js", url: "https://github.com/plotly/plotly.js" };
const NPM = { name: "npm: plotly.js", url: "https://www.npmjs.com/package/plotly.js" };
const V4 = { name: "Plotly docs: what's new in v4", url: "https://plotly.com/javascript/guides/whats-new-in-v4/" };
const CHANGELOG = { name: "GitHub: plotly.js changelog", url: "https://github.com/plotly/plotly.js/blob/master/CHANGELOG.md" };

export const library: Library = {
  slug: "plotly",
  name: "Plotly.js",
  tagline: "Scientific and 3D charts for the web",
  website: "https://plotly.com/javascript/",
  repo: "https://github.com/plotly/plotly.js",
  summary:
    "Plotly.js is a free, open-source charting library that describes every chart as JSON. It is strongest at statistical and scientific plots, and it draws 3D charts with WebGL. It suits analysts and engineering teams who want research-grade plots in the browser.",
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
      note: "Its JavaScript chart list has no gantt chart.",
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
    size: {
      value: "Not documented",
      note: "bundlejs could not build the whole plotly.js-dist-min 4.4.0 package, and Plotly also publishes smaller partial bundles.",
      sources: [
        { name: "bundlejs: plotly.js-dist-min size", url: "https://bundlejs.com/?q=plotly.js-dist-min" },
        { name: "GitHub: plotly.js bundles", url: "https://github.com/plotly/plotly.js/blob/master/dist/README.md" },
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
    "Teams that need gantt charts get them built in with FusionCharts.",
    "FusionCharts comes with 2,000+ maps as its makers count them, which helps teams that chart many regions.",
    "Built-in export to PDF and spreadsheets, plus commercial support, suits teams that send reports to clients.",
  ],
  checked: "2026-12-24",
};
