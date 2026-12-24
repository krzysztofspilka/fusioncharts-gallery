import type { LibraryEntry } from "@/lib/comparisons/types";

const PRICING = { name: "AG Charts: license and pricing", url: "https://www.ag-grid.com/charts/license-pricing/" };
const EDITIONS = { name: "AG Charts docs: Community vs Enterprise", url: "https://www.ag-grid.com/charts/javascript/community-vs-enterprise/" };
const REPO = { name: "GitHub: ag-grid/ag-charts", url: "https://github.com/ag-grid/ag-charts" };
const FEATURES = { name: "AG Charts docs: key features", url: "https://www.ag-grid.com/charts/javascript/key-features/" };
const ABOUT = { name: "AG Grid: about us", url: "https://www.ag-grid.com/about/" };
const COMMUNITY_NPM = { name: "npm: ag-charts-community", url: "https://www.npmjs.com/package/ag-charts-community" };
const LARGE_DATA = {
  name: "AG Charts docs: large dataset interactivity",
  url: "https://www.ag-grid.com/charts/javascript/large-dataset-interactivity/",
};

export const library: LibraryEntry = {
  slug: "ag-charts",
  name: "AG Charts",
  tagline: "Canvas charts from the makers of AG Grid",
  kind: "commercial",
  website: "https://www.ag-grid.com/charts/",
  repo: "https://github.com/ag-grid/ag-charts",
  logo: "/brand/libraries/ag-charts.webp",
  intro:
    "We compare FusionCharts with AG Charts. Although both have commercial editions and both serve business apps, there are differences that matter when you choose. AG Charts is known for handling large datasets and pairing with AG Grid, while FusionCharts is known for its maps and Gantt charts.",
  packages: { npm: ["ag-charts-community"], github: "ag-grid/ag-charts" },
  changelog: "https://www.ag-grid.com/charts/whats-new/",
  facts: {
    licence: {
      value: "MIT core, commercial Enterprise",
      note: "The Community edition is free under MIT, production use included.",
      sources: [PRICING, { name: "npm: ag-charts-enterprise", url: "https://www.npmjs.com/package/ag-charts-enterprise" }],
    },
    cost: {
      value: "Free core, paid Enterprise",
      note: "Enterprise is licensed per developer, with a 30-day free trial.",
      sources: [PRICING, EDITIONS],
    },
    support: {
      value: "Zendesk for Enterprise, GitHub for all",
      note: "Enterprise tickets go straight to the AG Charts developers, and Community users get help on GitHub.",
      sources: [PRICING, EDITIONS],
    },
    extendedSupport: {
      value: "Guaranteed response times, LTS versions",
      note: "Enterprise support comes with guaranteed response times, and a long-term support branch keeps getting bug and security fixes.",
      sources: [
        EDITIONS,
        { name: "AG Grid blog: long-term support", url: "https://www.ag-grid.com/blog/introducing-long-term-support-for-ag-grid-and-ag-charts/" },
      ],
    },
    securityFixes: {
      value: "Security contact and public CVE list",
      note: "Its docs list each reported CVE with the version that fixed it, and SonarQube scans the code.",
      sources: [
        { name: "AG Charts docs: security", url: "https://www.ag-grid.com/charts/javascript/security/" },
        { name: "GitHub: AG Charts security policy", url: "https://github.com/ag-grid/ag-charts/blob/latest/SECURITY.md" },
      ],
    },
    consulting: {
      value: "Through a recommended partner",
      note: "AG Grid's blog points teams to LiveLoveApp for AG Grid training and consultancy.",
      sources: [{ name: "AG Grid blog: friends of AG Grid", url: "https://www.ag-grid.com/blog/friends/" }],
    },
    rendering: {
      value: "Canvas",
      note: "Its docs and README describe it as a canvas-based charting library.",
      sources: [{ name: "AG Charts docs: quick start", url: "https://www.ag-grid.com/charts/javascript/quick-start/" }, REPO],
    },
    chartTypes: {
      value: "30+ in Enterprise",
      note: "As its docs count them, on top of basic types such as bar and pie in the free edition.",
      sources: [EDITIONS],
    },
    maps: {
      value: "Enterprise edition",
      note: "Its docs say AG Charts does not provide map or topology files, so you supply them.",
      sources: [{ name: "AG Charts docs: maps", url: "https://www.ag-grid.com/charts/javascript/maps/" }],
    },
    stock: {
      value: "Enterprise edition",
      note: "Financial Charts add candlestick and OHLC views with drawing tools.",
      sources: [{ name: "AG Charts docs: financial charts", url: "https://www.ag-grid.com/charts/javascript/financial-charts/" }, PRICING],
    },
    gantt: {
      value: "Not included",
      note: "Its docs list no Gantt series, and AG Grid points to its partner Bryntum Gantt.",
      sources: [FEATURES, { name: "AG Grid: Bryntum Gantt", url: "https://www.ag-grid.com/campaigns/bryntum-gantt/" }],
    },
    gauges: {
      value: "Enterprise edition",
      note: "Radial and linear gauges need an Enterprise license.",
      sources: [{ name: "AG Charts docs: radial gauge", url: "https://www.ag-grid.com/charts/javascript/radial-gauge/" }, FEATURES],
    },
    frameworks: {
      value: "React, Angular, Vue",
      note: "Each wrapper is an npm package from AG Grid, such as ag-charts-react.",
      sources: [
        EDITIONS,
        { name: "AG Charts docs: Vue installation", url: "https://www.ag-grid.com/charts/vue/installation/" },
        { name: "npm: ag-charts-react", url: "https://www.npmjs.com/package/ag-charts-react" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm packages.",
      sources: [COMMUNITY_NPM],
    },
    accessibility: {
      value: "Keyboard and screen reader support",
      note: "Its docs also publish a VPAT accessibility conformance report.",
      sources: [{ name: "AG Charts docs: accessibility", url: "https://www.ag-grid.com/charts/javascript/accessibility/" }, EDITIONS],
    },
    export: {
      value: "PNG built in",
      note: "The download API is in the free edition, while the right-click download menu needs Enterprise.",
      sources: [EDITIONS, { name: "AG Charts docs: context menu", url: "https://www.ag-grid.com/charts/javascript/context-menu/" }],
    },
    since: {
      value: "2020",
      note: "AG Charts Community came out as a standalone library in 2020, and Enterprise followed in 2023.",
      sources: [ABOUT, { name: "npm: ag-charts-community versions", url: "https://www.npmjs.com/package/ag-charts-community?activeTab=versions" }],
    },
    maker: {
      value: "AG Grid Ltd",
      note: "A self-funded London company that also makes the AG Grid data grid.",
      sources: [ABOUT, { name: "AG Charts docs: install your licence", url: "https://www.ag-grid.com/charts/javascript/license-install/" }],
    },
    largeData: {
      value: "1M+ points, interactive out of the box",
      note: "Its docs say charts stay smooth past a million points with no extra modules.",
      sources: [LARGE_DATA],
    },
    size: {
      value: "Not measured",
      note: "bundlejs could not build the ag-charts-community package, so no size is given.",
      sources: [{ name: "bundlejs: ag-charts-community size", url: "https://bundlejs.com/?q=ag-charts-community" }, COMMUNITY_NPM],
    },
    hosting: {
      value: "Self-hosted, with in-browser download",
      note: "Downloads happen in the browser, and an Enterprise package renders images on your own Node.js server.",
      sources: [
        { name: "AG Charts docs: download API", url: "https://www.ag-grid.com/charts/javascript/api-download/" },
        { name: "AG Charts docs: server-side rendering", url: "https://www.ag-grid.com/charts/javascript/server-side-rendering/" },
      ],
    },
  },
  statNotes: {
    downloads: "This counts the free Community package, which the Enterprise package builds on.",
  },
  strengths: [
    "Charts stay interactive with over a million points, with no extra setup.",
    "Keyboard navigation and screen reader support are built in, backed by a published VPAT report.",
    "It pairs with AG Grid, and one bundle license covers charts built straight from the grid.",
    "The Community edition is free under MIT, production use included.",
  ],
  fusionFits: [
    "FusionCharts includes Gantt charts, which AG Charts leaves to its partner Bryntum.",
    "FusionCharts comes with over 2,000 maps, while AG Charts asks you to supply map files.",
    "FusionCharts exports charts to PDF and their data to XLSX, right from the chart menu.",
  ],
  checked: "2026-12-24",
};
