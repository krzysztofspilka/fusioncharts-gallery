import type { LibraryEntry } from "@/lib/comparisons/types";

const NPM = { name: "npm: fusioncharts", url: "https://www.npmjs.com/package/fusioncharts" };
const REPO = { name: "GitHub: fusioncharts-dist", url: "https://github.com/fusioncharts/fusioncharts-dist" };
const PRICING = { name: "FusionCharts: plans and pricing", url: "https://cart.fusioncharts.com/" };
const CHART_LIST = { name: "FusionCharts docs: list of charts", url: "https://www.fusioncharts.com/dev/chart-guide/list-of-charts" };
const ZOOM_SCATTER = {
  name: "FusionCharts docs: zoom scatter chart",
  url: "https://www.fusioncharts.com/dev/chart-guide/standard-charts/zoom-scatter-chart",
};
const FUSIONTIME = { name: "FusionCharts: FusionTime", url: "https://www.fusioncharts.com/fusiontime" };
const SUPPORT = { name: "FusionCharts: support", url: "https://www.fusioncharts.com/support" };
const AUTO_EXPORT = {
  name: "FusionCharts docs: auto export",
  url: "https://www.fusioncharts.com/dev/exporting-charts/using-fc-export-server/modes-of-export/exporting-charts-and-chart-data-using-the-auto-export-feature",
};
const CLIENT_EXPORT = {
  name: "FusionCharts docs: client-side export",
  url: "https://www.fusioncharts.com/dev/exporting-charts/using-fc-export-server/modes-of-export/exporting-charts-and-chart-data-using-the-client-side-export-feature",
};

export const library: LibraryEntry = {
  slug: "fusioncharts",
  name: "FusionCharts",
  tagline: "Commercial JavaScript charts and maps",
  kind: "commercial",
  website: "https://www.fusioncharts.com/",
  repo: "https://github.com/fusioncharts/fusioncharts-dist",
  logo: "/brand/libraries/fusioncharts.webp",
  intro:
    "FusionCharts has turned data into clear, interactive charts since 2002. One package brings 100+ chart types and FusionTime, and every paid plan adds over 2,000 maps. It is part of Idera, Inc., and its plans include technical support.",
  packages: { npm: ["fusioncharts"] },
  changelog: "https://www.fusioncharts.com/dev/upgrading/change-log",
  facts: {
    licence: {
      value: "Commercial",
      note: "Each paid plan licenses FusionCharts for use in your own products, under the terms Idera publishes.",
      sources: [{ name: "Idera: FusionCharts legal terms", url: "https://www.ideracorp.com/Legal/FusionCharts" }, PRICING],
    },
    cost: {
      value: "Commercial license with free trial",
      note: "The free trial runs for 14 days, and paid plans come as annual or perpetual licenses.",
      sources: [PRICING, { name: "FusionCharts: 14-day trial", url: "https://resources.fusioncharts.com/download-14-days-trial/" }],
    },
    support: {
      value: "Technical support in every paid plan",
      note: "Its support team answers tickets from the support portal, and the community forum is open around the clock.",
      sources: [SUPPORT, PRICING, { name: "FusionCharts: contact support", url: "https://www.fusioncharts.com/contact-support" }],
    },
    extendedSupport: {
      value: "Platinum Support, priority bug fixes",
      note: "Platinum adds live chat and priority bug fixes, and Enterprise plans include priority support.",
      sources: [SUPPORT, PRICING],
    },
    securityFixes: {
      value: "Fixed in regular, documented releases",
      note: "Release notes call out security updates, and Idera's security program covers vulnerability management and secure development.",
      sources: [
        { name: "FusionCharts docs: change log", url: "https://www.fusioncharts.com/dev/upgrading/change-log" },
        { name: "FusionCharts docs: 4.1.0 change log", url: "https://docs.fusioncharts.com/archive/4.1.0/upgrading/change-log" },
        {
          name: "Idera: security and risk assessment overview",
          url: "https://www.ideracorp.com/~/media/IderaInc/Files/Idera%20Inc%20Security%20and%20Risk%20Assessment%20Overview%2020250224",
        },
      ],
    },
    consulting: {
      value: "Dashboard consulting from its experts",
      note: "Its experts help with dashboard design and with backends that handle millions of data points.",
      sources: [PRICING, { name: "FusionCharts: partners", url: "https://www.fusioncharts.com/partners" }],
    },
    rendering: {
      value: "SVG, with Canvas for zoom scatter",
      note: "The zoom scatter chart draws on Canvas so it can show more than a million points.",
      sources: [REPO, ZOOM_SCATTER],
    },
    chartTypes: {
      value: "100+",
      note: "As its website counts them, while its developer docs list 95+ by name.",
      sources: [{ name: "FusionCharts: charts", url: "https://www.fusioncharts.com/charts" }, CHART_LIST],
    },
    maps: {
      value: "Built in, 2,000+ maps",
      note: "The npm package ships the world and USA maps, and the fusionmaps package holds the rest.",
      sources: [
        { name: "FusionCharts: maps", url: "https://www.fusioncharts.com/maps" },
        { name: "npm: fusionmaps", url: "https://www.npmjs.com/package/fusionmaps" },
      ],
    },
    stock: {
      value: "Built in (FusionTime)",
      note: "FusionTime draws candlestick and OHLC charts with a time navigator, in the same package.",
      sources: [
        { name: "FusionCharts docs: FusionTime time navigator", url: "https://www.fusioncharts.com/dev/fusiontime/fusiontime-component/time-navigator" },
        FUSIONTIME,
      ],
    },
    gantt: {
      value: "Built in (FusionWidgets)",
      note: "The Gantt chart supports milestones and connectors between tasks.",
      sources: [{ name: "FusionCharts docs: Gantt chart", url: "https://www.fusioncharts.com/dev/chart-guide/standard-charts/gantt-chart" }, CHART_LIST],
    },
    gauges: {
      value: "Built in (FusionWidgets)",
      note: "FusionWidgets includes angular gauges and bullet graphs, among other single-value charts.",
      sources: [CHART_LIST],
    },
    frameworks: {
      value: "React, Angular, Vue, Svelte and 6 more",
      note: "Its integrations page also lists React Native and Flutter among its front-end wrappers.",
      sources: [
        { name: "FusionCharts: integrations", url: "https://www.fusioncharts.com/integrations/" },
        { name: "npm: react-fusioncharts", url: "https://www.npmjs.com/package/react-fusioncharts" },
      ],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the npm package, so @types/fusioncharts is no longer needed.",
      sources: [{ name: "npm: @types/fusioncharts", url: "https://www.npmjs.com/package/@types/fusioncharts" }, REPO],
    },
    accessibility: {
      value: "Keyboard and screen reader extension",
      note: "It ships in the npm package and covers 40 chart types, and its page marks it as beta.",
      sources: [
        { name: "FusionCharts: accessibility extension", url: "https://www.fusioncharts.com/extensions/accessibility" },
        { name: "FusionCharts: accessibility usage guide", url: "https://www.fusioncharts.com/extensions/accessibility/usage-guide" },
      ],
    },
    export: {
      value: "PNG, JPG, SVG, PDF, XLSX, CSV built in",
      note: "Charts export as images or PDF and their data as XLSX or CSV, in the browser or through an export server.",
      sources: [
        {
          name: "FusionCharts docs: configuring export",
          url: "https://www.fusioncharts.com/dev/exporting-charts/using-fc-export-server/configuring-the-export-feature",
        },
        CLIENT_EXPORT,
      ],
    },
    since: {
      value: "2002",
      note: "It began as six Flash charts and moved to JavaScript and SVG as the web changed.",
      sources: [
        { name: "FusionCharts: about us", url: "https://www.fusioncharts.com/about-us" },
        { name: "Wikipedia: FusionCharts", url: "https://en.wikipedia.org/wiki/FusionCharts" },
      ],
    },
    maker: {
      value: "Idera, Inc.",
      note: "FusionCharts joined Idera in 2020, alongside developer brands such as Sencha and Froala.",
      sources: [
        { name: "Idera: Idera acquires FusionCharts", url: "https://www.ideracorp.com/pressreleases/acquires-fusioncharts" },
        { name: "FusionCharts: about us", url: "https://www.fusioncharts.com/about-us" },
      ],
    },
    largeData: {
      value: "1M+ points, Canvas and auto-aggregation",
      note: "The zoom scatter chart draws over a million points on Canvas, and FusionTime aggregates millions of time-series points to fit the chart.",
      sources: [ZOOM_SCATTER, FUSIONTIME],
    },
    size: {
      value: "767 KB min+gzip main entry",
      note: "One npm package holds every chart type and FusionTime, and you can import just the charts you use.",
      sources: [{ name: "bundlejs: fusioncharts size", url: "https://bundlejs.com/?q=fusioncharts" }, NPM],
    },
    hosting: {
      value: "Self-hosted, with in-browser export",
      note: "Export runs in the browser or on your own server, and the default auto mode can fall back to a FusionCharts-hosted one.",
      sources: [REPO, AUTO_EXPORT, CLIENT_EXPORT],
    },
  },
  statFacts: {
    stars: {
      value: "Builds only, source is commercial",
      note: "The public fusioncharts-dist repo holds ready-made builds, so its stars don't measure how widely the library is used.",
      sources: [REPO, NPM],
    },
  },
  statNotes: {
    downloads: "npm counts only installs from npm, while FusionCharts also ships from its own CDN and as a direct download.",
    releases: "Every release ships with detailed, dated release notes.",
  },
  strengths: [
    "One npm package holds every chart type, gauges and Gantt charts included.",
    "Every paid plan includes over 2,000 maps and FusionTime for stock charts.",
    "Charts export to PDF and their data to XLSX, right from the chart menu.",
    "Technical support comes with every paid plan, and Enterprise adds priority help.",
  ],
  fusionFits: [],
  checked: "2026-12-24",
};
