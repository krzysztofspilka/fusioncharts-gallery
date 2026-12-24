import type { LibraryEntry } from "@/lib/comparisons/types";

const DOCS = { name: "visx docs: packages", url: "https://visx.airbnb.tech/docs" };
const README = { name: "GitHub: visx README", url: "https://github.com/airbnb/visx" };
const LICENSE = { name: "GitHub: visx license", url: "https://github.com/airbnb/visx/blob/master/LICENSE" };
const CHANGELOG = { name: "GitHub: visx changelog", url: "https://github.com/airbnb/visx/blob/master/CHANGELOG.md" };
const NPM = { name: "npm: @visx/shape", url: "https://www.npmjs.com/package/@visx/shape" };
const INFOQ = { name: "InfoQ: Airbnb releases visx 1.0", url: "https://www.infoq.com/news/2020/12/airbnb-visx-data-visualization" };
const XYCHART = { name: "GitHub: @visx/xychart README", url: "https://github.com/airbnb/visx/tree/master/packages/visx-xychart" };
const DISCUSSIONS = { name: "GitHub: visx discussions", url: "https://github.com/airbnb/visx/discussions" };

export const library: LibraryEntry = {
  slug: "visx",
  name: "visx",
  tagline: "Airbnb's React visualization primitives",
  kind: "open",
  website: "https://visx.airbnb.tech/",
  repo: "https://github.com/airbnb/visx",
  logo: "/brand/libraries/visx.webp",
  intro:
    "We compare FusionCharts with visx. Although visx is open source and FusionCharts is commercial, both are proven in production and draw crisp SVG charts in React apps, and they differ in ways that matter when you choose. FusionCharts is known for over 100 ready-made chart types, while visx is known for building blocks for custom charts.",
  packages: { npm: ["@visx/shape"], github: "airbnb/visx" },
  changelog: "https://github.com/airbnb/visx/releases",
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
      value: "Community on GitHub",
      note: "Questions go to its GitHub issues and discussions.",
      sources: [
        { name: "GitHub: visx issues", url: "https://github.com/airbnb/visx/issues" },
        DISCUSSIONS,
      ],
    },
    extendedSupport: {
      value: "Not offered by Airbnb",
      note: "Airbnb shares visx as open source, with help from the community on GitHub.",
      sources: [README, DISCUSSIONS],
    },
    securityFixes: {
      value: "Reported through Airbnb's bug bounty",
      note: "Its security policy sends reports to Airbnb's HackerOne program, where Airbnb's team triages them.",
      sources: [{ name: "GitHub: visx security policy", url: "https://github.com/airbnb/visx/security/policy" }],
    },
    consulting: {
      value: "Not offered by Airbnb",
      note: "Its docs and a gallery of examples help teams learn it instead.",
      sources: [README, DOCS],
    },
    rendering: {
      value: "SVG",
      note: "Its primitives render SVG elements through React, with d3 doing the math.",
      sources: [README, DOCS],
    },
    chartTypes: {
      value: "Building blocks in 36 packages",
      note: "You compose charts from primitives, and @visx/xychart adds a chart-level API.",
      sources: [DOCS, XYCHART],
    },
    maps: {
      value: "Geo projections; you bring map data",
      note: "@visx/geo projects the features you pass in, and its gallery demo loads its own world map file.",
      sources: [
        { name: "GitHub: @visx/geo README", url: "https://github.com/airbnb/visx/tree/master/packages/visx-geo" },
        {
          name: "GitHub: visx Mercator demo",
          url: "https://github.com/airbnb/visx/blob/master/packages/visx-demo/src/sandboxes/visx-geo-mercator/Example.tsx",
        },
      ],
    },
    stock: {
      value: "Not included",
      note: "Its package list has no candlestick or stock chart.",
      sources: [DOCS],
    },
    gantt: {
      value: "Not included",
      note: "Its package list has no Gantt chart.",
      sources: [DOCS],
    },
    gauges: {
      value: "Not included",
      note: "Its package list has no gauge, though @visx/shape includes arcs to draw one.",
      sources: [DOCS, { name: "GitHub: @visx/shape shapes", url: "https://github.com/airbnb/visx/tree/master/packages/visx-shape/src/shapes" }],
    },
    frameworks: {
      value: "React (built for it)",
      note: "It supports React 18 and 19, and its FAQ says Preact works through an alias.",
      sources: [README],
    },
    typescript: {
      value: "Built in",
      note: "Every package was rewritten in TypeScript and ships its own types.",
      sources: [CHANGELOG, INFOQ],
    },
    accessibility: {
      value: "Up to your markup",
      note: "XYChart has focus handlers for keyboard use, and its repo holds an @visx/a11y helper package.",
      sources: [XYCHART, { name: "GitHub: @visx/a11y README", url: "https://github.com/airbnb/visx/tree/master/packages/visx-a11y" }],
    },
    export: {
      value: "Not built in",
      note: "You render the svg element yourself, as its README shows, so saving it is up to your app.",
      sources: [README, DOCS],
    },
    since: {
      value: "2017",
      note: "It began as vx in 2017 and reached version 1.0 as visx in 2020.",
      sources: [INFOQ, CHANGELOG],
    },
    maker: {
      value: "Airbnb",
      note: "Airbnb built it and used it in production for over two years before version 1.0.",
      sources: [INFOQ, README],
    },
    largeData: {
      value: "Not documented",
      note: "Its primitives render SVG through React, and its docs list no sampling or Canvas mode.",
      sources: [DOCS, README],
    },
    size: {
      value: "15 KB min+gzip",
      note: "The @visx/shape 4.0.0 package, measured by bundlejs; each visx package installs on its own.",
      sources: [{ name: "bundlejs: @visx/shape size", url: "https://bundlejs.com/?q=@visx/shape" }, README],
    },
    hosting: {
      value: "Fully self-hosted",
      note: "Its packages install from npm and render inside your own React app.",
      sources: [NPM, README],
    },
  },
  statNotes: {
    downloads: "It counts @visx/shape, the package its docs call the core of visx.",
  },
  strengths: [
    "Its low-level primitives let teams build fully custom charts or a chart library of their own.",
    "You install only the packages you use, which keeps bundles small.",
    "D3 does the math while React updates the DOM, so charts fit naturally into React code.",
    "Airbnb used it in production on Airbnb.com before its 1.0 release.",
  ],
  fusionFits: [
    "FusionCharts offers over 100 ready-made chart types, so common charts take configuration rather than assembly.",
    "FusionCharts includes ready-made maps and Gantt charts.",
    "FusionCharts has built-in export, and its paid plans include technical support.",
  ],
  checked: "2026-12-24",
};
