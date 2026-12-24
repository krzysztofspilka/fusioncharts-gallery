import type { Library } from "@/lib/comparisons/types";

const COMPONENTS = { name: "Nivo docs: components", url: "https://nivo.rocks/components/" };
const REPO = { name: "GitHub: plouc/nivo", url: "https://github.com/plouc/nivo" };
const NPM = { name: "npm: @nivo/bar", url: "https://www.npmjs.com/package/@nivo/bar" };
const BAR = { name: "Nivo docs: bar chart", url: "https://nivo.rocks/bar/" };

export const library: Library = {
  slug: "nivo",
  name: "Nivo",
  tagline: "React charts built on D3",
  website: "https://nivo.rocks/",
  repo: "https://github.com/plouc/nivo",
  summary:
    "Nivo is a free, open-source set of React chart components built on D3. Most charts come in SVG and canvas versions, and some can also render on a server. It suits React teams that want animated charts they can shape through props.",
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
      note: "Its component list has no gantt chart.",
      sources: [COMPONENTS],
    },
    gauges: {
      value: "Bullet chart only",
      note: "Its component list has a bullet chart but no dial gauge.",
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
    size: {
      value: "102 KB min+gzip",
      note: "The whole @nivo/bar 0.99.0 package, measured by bundlejs; each chart type is a separate package.",
      sources: [{ name: "bundlejs: @nivo/bar size", url: "https://bundlejs.com/?q=@nivo/bar" }],
    },
  },
  strengths: [
    "Many charts come in both SVG and canvas versions.",
    "Its website has live controls for each chart, which makes settings easy to explore.",
    "Animations come built in, powered by react-spring.",
    "It covers less common charts, such as Marimekko and swarm plots.",
  ],
  fusionFits: [
    "FusionCharts includes gantt and stock charts, which Nivo's component list doesn't have.",
    "FusionCharts has built-in export, including PDF and spreadsheets.",
    "Teams outside React can use FusionCharts' official wrappers for Vue and Angular.",
  ],
  checked: "2026-12-24",
};
