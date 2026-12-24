import type { LibraryEntry } from "@/lib/comparisons/types";

const COMPONENTS = { name: "Nivo docs: components", url: "https://nivo.rocks/components/" };
const REPO = { name: "GitHub: plouc/nivo", url: "https://github.com/plouc/nivo" };
const NPM = { name: "npm: @nivo/bar", url: "https://www.npmjs.com/package/@nivo/bar" };
const BAR = { name: "Nivo docs: bar chart", url: "https://nivo.rocks/bar/" };
const ISSUES = { name: "GitHub: nivo issues", url: "https://github.com/plouc/nivo/issues" };

export const library: LibraryEntry = {
  slug: "nivo",
  name: "Nivo",
  tagline: "React charts built on D3",
  kind: "open",
  website: "https://nivo.rocks/",
  repo: "https://github.com/plouc/nivo",
  logo: "/brand/libraries/nivo.webp",
  intro:
    "We compare FusionCharts with Nivo. Although Nivo is open source and FusionCharts is commercial, both work well in React apps, and they differ in ways that matter when you choose. Nivo is known for animated React charts, while FusionCharts is known for business dashboards across many frameworks.",
  packages: { npm: ["@nivo/core"], github: "plouc/nivo" },
  changelog: "https://github.com/plouc/nivo/releases",
  statNotes: {
    downloads: "Counts @nivo/core, which its README says every nivo install needs.",
  },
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
      value: "Community on Discord and GitHub",
      note: "Its README points users to the nivo Discord community for discussion.",
      sources: [REPO, ISSUES],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Its README lists community help on Discord, with no paid plans.",
      sources: [REPO],
    },
    securityFixes: {
      value: "No published security policy",
      note: "Its GitHub security page shows no policy, and problems are reported in its GitHub issues.",
      sources: [{ name: "GitHub: nivo security", url: "https://github.com/plouc/nivo/security" }, ISSUES],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "Its website offers an interactive playground and guides for learning it instead.",
      sources: [REPO, COMPONENTS],
    },
    rendering: {
      value: "SVG and Canvas",
      note: "Several charts also come in an HTML version, as its component list shows.",
      sources: [COMPONENTS, REPO],
    },
    chartTypes: {
      value: "31 components",
      note: "As listed in its components explorer.",
      sources: [COMPONENTS],
    },
    maps: {
      value: "Built in (@nivo/geo)",
      note: "Its Choropleth and GeoMap components draw geographic features.",
      sources: [COMPONENTS, { name: "Nivo docs: choropleth", url: "https://nivo.rocks/choropleth/" }],
    },
    stock: {
      value: "Not included",
      note: "Its component list has no candlestick chart.",
      sources: [COMPONENTS],
    },
    gantt: {
      value: "Not included",
      note: "Its component list has no Gantt chart.",
      sources: [COMPONENTS],
    },
    gauges: {
      value: "Bullet chart; no dial gauge",
      note: "Its component list has a bullet chart for single values.",
      sources: [COMPONENTS, { name: "Nivo docs: bullet chart", url: "https://nivo.rocks/bullet/" }],
    },
    frameworks: {
      value: "React (built for it)",
      note: "Nivo is a set of React components.",
      sources: [REPO],
    },
    typescript: {
      value: "Built in",
      note: "Each package ships its own type definitions.",
      sources: [NPM, REPO],
    },
    accessibility: {
      value: "ARIA props, keyboard focus on Bar",
      note: "Charts accept ARIA labels, and the bar chart's isFocusable option lets keyboard users step through bars.",
      sources: [BAR, { name: "GitHub: nivo bar chart props", url: "https://github.com/plouc/nivo/blob/master/website/src/data/components/bar/props.ts" }],
    },
    export: {
      value: "SVG via its HTTP API",
      note: "The HTTP rendering API returns a chart as SVG, and in-browser download is not documented.",
      sources: [{ name: "Nivo docs: bar HTTP API", url: "https://nivo.rocks/bar/api/" }, REPO],
    },
    since: {
      value: "2016",
      note: "Raphaël Benitte started it in 2016, and the scoped @nivo packages followed in late 2017.",
      sources: [
        { name: "npm: nivo versions", url: "https://www.npmjs.com/package/nivo?activeTab=versions" },
        { name: "npm: @nivo/core versions", url: "https://www.npmjs.com/package/@nivo/core?activeTab=versions" },
      ],
    },
    maker: {
      value: "Raphaël Benitte and contributors",
      note: "Raphaël Benitte created it, and backers help fund the work through Open Collective.",
      sources: [{ name: "GitHub: nivo license", url: "https://github.com/plouc/nivo/blob/master/LICENSE.md" }, REPO],
    },
    largeData: {
      value: "Canvas versions of many charts",
      note: "Its docs call the canvas versions well suited for large data sets, since they keep the page's DOM small.",
      sources: [
        { name: "Nivo docs: line canvas", url: "https://nivo.rocks/line/canvas/" },
        { name: "Nivo docs: scatter plot canvas", url: "https://nivo.rocks/scatterplot/canvas/" },
      ],
    },
    size: {
      value: "102 KB min+gzip",
      note: "The whole @nivo/bar 0.99.0 package, measured by bundlejs; each chart type is a separate package.",
      sources: [{ name: "bundlejs: @nivo/bar size", url: "https://bundlejs.com/?q=@nivo/bar" }],
    },
    hosting: {
      value: "Runs in your app",
      note: "Charts render in your React app, and its repo documents a self-hosted render API for server images.",
      sources: [REPO, { name: "GitHub: nivo Docker deployment", url: "https://github.com/plouc/nivo/blob/master/DEPLOY_DOCKER.md" }],
    },
  },
  strengths: [
    "Many charts come in both SVG and canvas versions.",
    "Its website has live controls for each chart, which makes settings easy to explore.",
    "Animations come built in, powered by react-spring.",
    "It covers less common charts, such as Marimekko and swarm plots.",
  ],
  fusionFits: [
    "FusionCharts includes Gantt and stock charts, which sit outside Nivo's component list.",
    "FusionCharts has built-in export, including PDF and spreadsheets.",
    "Teams outside React can use FusionCharts' official wrappers for Vue and Angular.",
  ],
  checked: "2026-12-24",
};
