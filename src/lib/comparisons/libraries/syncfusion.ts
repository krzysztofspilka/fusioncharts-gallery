import type { LibraryEntry } from "@/lib/comparisons/types";

const PRODUCT = { name: "Syncfusion: JavaScript Charts", url: "https://www.syncfusion.com/javascript-ui-controls/js-charts" };
const STOCK = { name: "Syncfusion: JavaScript Stock Chart", url: "https://www.syncfusion.com/javascript-ui-controls/js-stock-chart" };
const COMMUNITY = { name: "Syncfusion: community license", url: "https://www.syncfusion.com/products/communitylicense" };
const PRICING = { name: "Syncfusion: pricing", url: "https://www.syncfusion.com/sales/teamlicense" };
const ABOUT = { name: "Syncfusion: about us", url: "https://www.syncfusion.com/company/about-us" };
const RENDER = { name: "Syncfusion docs: chart rendering methods", url: "https://ej2.syncfusion.com/documentation/chart/render-methods/" };
const NPM = { name: "npm: @syncfusion/ej2-charts", url: "https://www.npmjs.com/package/@syncfusion/ej2-charts" };
const SLA = { name: "Syncfusion: support SLA", url: "https://www.syncfusion.com/legal/sla/" };
const DISCLOSURE = { name: "Syncfusion: responsible disclosure", url: "https://www.syncfusion.com/legal/responsible-disclosure/" };
const PARTNER = { name: "Syncfusion: Premier Custom Development Partner", url: "https://www.syncfusion.com/company/partners/featured-partner" };
const REPO = {
  name: "GitHub: ej2-javascript-ui-controls, charts",
  url: "https://github.com/syncfusion/ej2-javascript-ui-controls/tree/master/src/charts",
};

export const library: LibraryEntry = {
  slug: "syncfusion",
  name: "Syncfusion Charts",
  tagline: "Enterprise charts for Angular and Blazor",
  kind: "commercial",
  website: "https://www.syncfusion.com/javascript-ui-controls/js-charts",
  repo: "https://github.com/syncfusion/ej2-javascript-ui-controls",
  logo: "/brand/libraries/syncfusion.webp",
  intro:
    "We compare FusionCharts with Syncfusion Charts. Although both are commercial and both are mature, there are differences that matter when you choose. Syncfusion Charts comes in a broad suite of UI components with a free community license, while FusionCharts specializes in charts and maps.",
  packages: { npm: ["@syncfusion/ej2-charts"], github: "syncfusion/ej2-javascript-ui-controls" },
  changelog: "https://ej2.syncfusion.com/documentation/release-notes/",
  facts: {
    licence: {
      value: "Commercial, free community license",
      note: "Individuals and small companies can qualify for the free community license, within limits on revenue and team size.",
      sources: [COMMUNITY, PRODUCT],
    },
    cost: {
      value: "Commercial license with free trial",
      note: "Licenses are sold per developer per year, for the Chart SDK alone or the whole suite.",
      sources: [PRICING, STOCK],
    },
    support: {
      value: "Support in every license",
      note: "Every paid product includes Business Support, and the community license includes support tickets and forums.",
      sources: [PRICING, COMMUNITY],
    },
    extendedSupport: {
      value: "Enterprise Support, with hotfixes",
      note: "Its first reply comes within 8 business hours, and hotfixes are available outside the regular release cycle.",
      sources: [SLA, PRICING],
    },
    securityFixes: {
      value: "Critical fixes until product retirement",
      note: "Reports go to a dedicated security address, and its SLA covers critical fixes for customers with an active subscription.",
      sources: [DISCLOSURE, SLA],
    },
    consulting: {
      value: "Custom development through a partner",
      note: "Syncfusion refers customers to Devessence, its Premier Custom Development Partner.",
      sources: [PARTNER],
    },
    rendering: {
      value: "SVG, with a Canvas mode",
      note: "SVG is the default, and Canvas suits large datasets and frequent live updates.",
      sources: [RENDER, PRODUCT],
    },
    chartTypes: {
      value: "55+",
      note: "As its product page counts them, while its npm readme says 50+.",
      sources: [PRODUCT, NPM],
    },
    maps: {
      value: "Separate Maps component",
      note: "It draws the GeoJSON shapes you load, from a local file or a URL.",
      sources: [{ name: "Syncfusion docs: Maps getting started", url: "https://ej2.syncfusion.com/documentation/maps/getting-started" }, PRODUCT],
    },
    stock: {
      value: "Stock Chart, in the charts package",
      note: "It draws candlestick and OHLC series, with a period selector for quick date ranges.",
      sources: [STOCK, { name: "Syncfusion docs: Stock Chart getting started", url: "https://ej2.syncfusion.com/documentation/stock-chart/getting-started" }],
    },
    gantt: {
      value: "Separate Gantt component",
      note: "It ships in its own package and is sold as the Gantt SDK or within the full suite.",
      sources: [{ name: "Syncfusion docs: Gantt getting started", url: "https://ej2.syncfusion.com/documentation/gantt/getting-started" }, PRICING],
    },
    gauges: {
      value: "Separate gauge components",
      note: "Circular and linear gauges have their own packages, while the bullet chart is in the charts package.",
      sources: [
        { name: "Syncfusion docs: Circular Gauge getting started", url: "https://ej2.syncfusion.com/documentation/circular-gauge/getting-started" },
        { name: "Syncfusion docs: Bullet Chart getting started", url: "https://ej2.syncfusion.com/documentation/bullet-chart/getting-started" },
      ],
    },
    frameworks: {
      value: "Angular, React, Vue, Blazor and more",
      note: "Its pricing page also lists ASP.NET Core and plain JavaScript.",
      sources: [PRODUCT, PRICING],
    },
    typescript: {
      value: "Built in",
      note: "The source is written in TypeScript, and type definitions ship in the npm package.",
      sources: [REPO, NPM],
    },
    accessibility: {
      value: "Keyboard and screen reader support",
      note: "Its docs base the support on WCAG 2.2 and Section 508.",
      sources: [{ name: "Syncfusion docs: Chart accessibility", url: "https://ej2.syncfusion.com/documentation/chart/accessibility" }, PRODUCT],
    },
    export: {
      value: "PNG, JPEG, SVG, PDF, XLSX, CSV",
      note: "Charts also print straight from the browser.",
      sources: [{ name: "Syncfusion docs: print and export", url: "https://ej2.syncfusion.com/documentation/chart/chart-print" }],
    },
    since: {
      value: "2017",
      note: "Essential JS 2 Charts first came out on npm in May 2017, and Syncfusion itself dates from 2001.",
      sources: [{ name: "npm: @syncfusion/ej2-charts versions", url: "https://www.npmjs.com/package/@syncfusion/ej2-charts?activeTab=versions" }, ABOUT],
    },
    maker: {
      value: "Syncfusion, Inc.",
      note: "Founded in 2001, it is based in Research Triangle Park, North Carolina.",
      sources: [ABOUT],
    },
    largeData: {
      value: "Canvas mode and data sampling",
      note: "Its product page says the charts also use point reduction and viewport-based rendering.",
      sources: [RENDER, PRODUCT],
    },
    size: {
      value: "752 KB min+gzip",
      note: "The whole @syncfusion/ej2-charts 36.1.30 main entry with its dependencies, measured by bundlejs.",
      sources: [{ name: "bundlejs: @syncfusion/ej2-charts size", url: "https://bundlejs.com/?q=@syncfusion/ej2-charts" }, NPM],
    },
    hosting: {
      value: "Self-hosted, key checked offline",
      note: "You register a license key in code, and validation runs offline with no internet access needed.",
      sources: [{ name: "Syncfusion docs: license key registration", url: "https://ej2.syncfusion.com/documentation/licensing/license-key-registration" }, NPM],
    },
  },
  statNotes: {
    stars: "The repo holds all of Syncfusion's JavaScript controls, charts included.",
  },
  strengths: [
    "It counts 55+ chart types, with a Stock Chart in the same package.",
    "Keyboard navigation and screen reader support follow WCAG 2.2 and Section 508.",
    "A free community license helps individuals and small companies get started.",
    "Matching chart components cover Blazor as well as the main JavaScript frameworks.",
  ],
  fusionFits: [
    "FusionCharts comes with over 2,000 ready-made maps, so there are no map files to source.",
    "Gauges and Gantt charts ship in the FusionCharts package, beside the standard chart types.",
    "FusionTime brings a time navigator and automatic aggregation for long time series.",
  ],
  checked: "2026-12-24",
};
