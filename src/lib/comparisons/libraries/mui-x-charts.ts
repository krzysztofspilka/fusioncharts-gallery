import type { LibraryEntry } from "@/lib/comparisons/types";

const OVERVIEW = { name: "MUI X docs: Charts overview", url: "https://mui.com/x/react-charts/" };
const LICENSING = { name: "MUI X docs: licensing", url: "https://mui.com/x/introduction/licensing/" };
const PRICING = { name: "MUI: pricing", url: "https://mui.com/pricing/" };
const QUICKSTART = { name: "MUI X docs: Charts quickstart", url: "https://mui.com/x/react-charts/quickstart/" };
const PERFORMANCE = { name: "MUI X docs: Charts performance", url: "https://mui.com/x/react-charts/performance/" };
const NPM = { name: "npm: @mui/x-charts", url: "https://www.npmjs.com/package/@mui/x-charts" };
const REPO = { name: "GitHub: mui/mui-x", url: "https://github.com/mui/mui-x" };
const SUPPORT = { name: "MUI X docs: support", url: "https://mui.com/x/introduction/support/" };

export const library: LibraryEntry = {
  slug: "mui-x-charts",
  name: "MUI X Charts",
  tagline: "Charts for React and Material UI apps",
  kind: "commercial",
  website: "https://mui.com/x/react-charts/",
  repo: "https://github.com/mui/mui-x",
  logo: "/brand/libraries/mui-x-charts.webp",
  intro:
    "We compare FusionCharts with MUI X Charts. Although MUI X Charts has a free MIT core, both are backed by companies that sell commercial licenses with support, and there are differences that matter when you choose. MUI X Charts is known for matching Material UI apps, while FusionCharts is known for its maps and its wide framework support.",
  packages: { npm: ["@mui/x-charts"], github: "mui/mui-x" },
  changelog: "https://github.com/mui/mui-x/releases",
  facts: {
    licence: {
      value: "MIT core, commercial Pro and Premium",
      note: "The free @mui/x-charts package is MIT, while the Pro and Premium packages need a commercial license.",
      sources: [LICENSING, NPM],
    },
    cost: {
      value: "Free core, paid Pro and Premium",
      note: "Pro and Premium are licensed per front-end developer per year, and you can evaluate them for 30 days first.",
      sources: [PRICING, LICENSING],
    },
    support: {
      value: "Technical support in Pro and Premium",
      note: "Free users get help on GitHub and Stack Overflow, and Premium issues get higher priority.",
      sources: [SUPPORT, PRICING],
    },
    extendedSupport: {
      value: "Priority Support add-on, two-year LTS",
      note: "The paid add-on guarantees a first answer within 24 hours, and older majors get two years of long-term support.",
      sources: [SUPPORT, PRICING],
    },
    securityFixes: {
      value: "Security policy, LTS security fixes",
      note: "Reports go to a dedicated security address, and its docs list how long each version gets security fixes.",
      sources: [{ name: "GitHub: MUI X security policy", url: "https://github.com/mui/mui-x/blob/master/SECURITY.md" }, SUPPORT],
    },
    consulting: {
      value: "Contract work from MUI X engineers",
      note: "Its engineers may take paid contract work tied to MUI X, though not general React work.",
      sources: [SUPPORT],
    },
    rendering: {
      value: "SVG, with WebGL in Premium",
      note: "Some Premium charts can switch to a WebGL renderer that draws on a single canvas.",
      sources: [OVERVIEW, PERFORMANCE],
    },
    chartTypes: {
      value: "14 on its chart list",
      note: "Core types are free, while advanced ones such as funnel and sankey need Pro or Premium.",
      sources: [OVERVIEW, PRICING],
    },
    maps: {
      value: "Map chart in preview, Premium",
      note: "Its docs mark the map chart as a preview, and you supply the GeoJSON shapes.",
      sources: [{ name: "MUI X docs: map", url: "https://mui.com/x/react-charts/map/" }, OVERVIEW],
    },
    stock: {
      value: "Candlestick chart in Premium",
      note: "The candlestick chart plots price movement over time and supports zoom and pan.",
      sources: [{ name: "MUI X docs: candlestick", url: "https://mui.com/x/react-charts/candlestick/" }, OVERVIEW],
    },
    gantt: {
      value: "Not included",
      note: "Its docs list Gantt charts among the charts it plans to add.",
      sources: [OVERVIEW, PRICING],
    },
    gauges: {
      value: "Built in, free",
      note: "The Gauge component ships in the free package.",
      sources: [{ name: "MUI X docs: gauge", url: "https://mui.com/x/react-charts/gauge/" }, OVERVIEW],
    },
    frameworks: {
      value: "React only",
      note: "It builds on Material UI, which it lists as a peer dependency.",
      sources: [QUICKSTART, NPM],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the package and need TypeScript 5.0 or later.",
      sources: [QUICKSTART, NPM],
    },
    accessibility: {
      value: "Keyboard navigation on by default",
      note: "The library aims at WCAG 2.2 level AA, and animations follow the reduced-motion setting.",
      sources: [{ name: "MUI X docs: Charts accessibility", url: "https://mui.com/x/react-charts/accessibility/" }],
    },
    export: {
      value: "Image and PDF in Pro, Excel in Premium",
      note: "Images export as PNG or JPEG, and PDF goes through the browser's print dialog.",
      sources: [{ name: "MUI X docs: Charts export", url: "https://mui.com/x/react-charts/export/" }, OVERVIEW],
    },
    since: {
      value: "2023",
      note: "The first alpha came out on npm in June 2023, and a stable version followed later that year.",
      sources: [
        { name: "npm: @mui/x-charts versions", url: "https://www.npmjs.com/package/@mui/x-charts?activeTab=versions" },
        { name: "MUI blog: MUI X v6.18.0 features", url: "https://mui.com/blog/mui-x-end-v6-features/" },
      ],
    },
    maker: {
      value: "MUI, makers of Material UI",
      note: "The team has built MIT-licensed React components since 2014, starting with Material UI.",
      sources: [LICENSING, REPO],
    },
    largeData: {
      value: "Batched SVG free, WebGL in Premium",
      note: "Pro adds data sampling, and the WebGL renderer can draw hundreds of thousands of points.",
      sources: [PERFORMANCE, OVERVIEW],
    },
    size: {
      value: "195 KB min+gzip",
      note: "The @mui/x-charts 9.20.0 main entry, measured by bundlejs with the React and Material UI code it uses.",
      sources: [{ name: "bundlejs: @mui/x-charts size", url: "https://bundlejs.com/?q=@mui/x-charts" }, NPM],
    },
    hosting: {
      value: "Self-hosted, key checked offline",
      note: "The paid license key is checked without network requests, and telemetry for the paid packages runs only in development, with an opt-out.",
      sources: [LICENSING, { name: "MUI X docs: telemetry", url: "https://mui.com/x/guides/telemetry/" }],
    },
  },
  statNotes: {
    stars: "The repo holds all of MUI X, charts included.",
    downloads: "This counts the free package, which the Pro and Premium packages build on.",
  },
  strengths: [
    "The core charts are free under the MIT license, with paid tiers for advanced needs.",
    "Charts share Material UI's theming, so they match the rest of a Material UI app.",
    "You can compose charts from building blocks such as axes and legends.",
    "Premium adds a WebGL renderer for dense data.",
  ],
  fusionFits: [
    "FusionCharts suits teams beyond React, with official wrappers for Angular and Vue too.",
    "FusionCharts includes Gantt charts in its package, and every paid plan adds over 2,000 maps.",
    "FusionCharts exports charts to PDF and their data to XLSX, right from the chart menu.",
  ],
  checked: "2026-12-24",
};
