import type { LibraryEntry } from "@/lib/comparisons/types";

const REPO = { name: "GitHub: Apache ECharts", url: "https://github.com/apache/echarts" };
const README = { name: "GitHub: Apache ECharts README", url: "https://github.com/apache/echarts/blob/master/README.md" };
const NPM = { name: "npm: echarts", url: "https://www.npmjs.com/package/echarts" };
const HOME = { name: "Apache ECharts: home page", url: "https://echarts.apache.org/en/index.html" };
const FEATURES = { name: "Apache ECharts: features", url: "https://echarts.apache.org/en/feature.html" };
const IMPORT = { name: "ECharts handbook: import", url: "https://echarts.apache.org/handbook/en/basics/import/" };
const GEO = { name: "ECharts docs: geo option", url: "https://echarts.apache.org/en/option.html#geo" };
const ASF_NEWS = {
  name: "Apache Software Foundation: ECharts becomes a top-level project",
  url: "https://news.apache.org/foundation/entry/the-apache-software-foundation-announces71",
};
const INCUBATOR = { name: "Apache Incubator: ECharts status", url: "https://incubator.apache.org/projects/echarts.html" };
const MAILLIST = { name: "Apache ECharts: mailing list", url: "https://echarts.apache.org/en/maillist.html" };
const SECURITY = { name: "Apache ECharts: security", url: "https://echarts.apache.org/en/security.html" };
const ASF_SECURITY = { name: "Apache Software Foundation: security", url: "https://www.apache.org/security/" };

export const library: LibraryEntry = {
  slug: "echarts",
  name: "Apache ECharts",
  tagline: "Open-source charts from Apache",
  kind: "open",
  website: "https://echarts.apache.org/",
  repo: "https://github.com/apache/echarts",
  logo: "/brand/libraries/echarts.webp",
  intro:
    "We compare FusionCharts with Apache ECharts. Although ECharts is open source and FusionCharts is commercial, both offer a wide range of interactive charts, and they differ in ways that matter when you choose. ECharts shines at drawing very large datasets, while FusionCharts pairs its charts with over 2,000 maps and vendor support.",
  packages: { npm: ["echarts"], github: "apache/echarts" },
  changelog: "https://echarts.apache.org/en/changelog.html",
  facts: {
    licence: {
      value: "Apache 2.0",
      sources: [REPO, NPM],
    },
    cost: {
      value: "Free",
      note: "The Apache 2.0 license allows commercial use at no cost.",
      sources: [REPO],
    },
    support: {
      value: "Community on GitHub and a mailing list",
      note: "Its README sends bug reports to GitHub issues and general questions to the dev mailing list.",
      sources: [README, MAILLIST],
    },
    extendedSupport: {
      value: "Not offered by its makers",
      note: "Help comes from its community, through GitHub issues and the dev mailing list.",
      sources: [README, MAILLIST],
    },
    securityFixes: {
      value: "Private reports via the ASF process",
      note: "Reports go privately to security@apache.org, and the ASF process delivers each fix in a new release.",
      sources: [SECURITY, ASF_SECURITY],
    },
    consulting: {
      value: "Not offered by its makers",
      note: "An open community runs it at the Apache Software Foundation.",
      sources: [ASF_NEWS, README],
    },
    rendering: {
      value: "Canvas or SVG",
      note: "One setting switches between the two, and the separate ECharts GL extension adds WebGL for 3D charts.",
      sources: [HOME, FEATURES],
    },
    chartTypes: {
      value: "20+",
      note: "As listed on its home page, along with a dozen components that combine with them.",
      sources: [HOME],
    },
    maps: {
      value: "Built in; you supply the map data",
      note: "The geo component and map series draw GeoJSON or SVG maps that you register; the package ships no map files.",
      sources: [GEO, { name: "jsDelivr: echarts package files", url: "https://www.jsdelivr.com/package/npm/echarts" }],
    },
    stock: {
      value: "Candlestick and data zoom built in",
      note: "A stock-style chart pairs the candlestick series with the dataZoom slider.",
      sources: [
        { name: "ECharts docs: candlestick series", url: "https://echarts.apache.org/en/option.html#series-candlestick" },
        { name: "ECharts docs: dataZoom slider", url: "https://echarts.apache.org/en/option.html#dataZoom-slider" },
      ],
    },
    gantt: {
      value: "Not included",
      note: "Its examples gallery builds a Gantt-style chart with the custom series.",
      sources: [{ name: "ECharts examples: Gantt chart of airport flights", url: "https://echarts.apache.org/examples/en/editor.html?c=custom-gantt-flight" }],
    },
    gauges: {
      value: "Built in",
      note: "The gauge series draws dial gauges.",
      sources: [{ name: "ECharts docs: gauge series", url: "https://echarts.apache.org/en/option.html#series-gauge" }],
    },
    frameworks: {
      value: "Vue (vue-echarts extension)",
      note: "Its README lists vue-echarts as an extension; React and Angular wrappers come from the community.",
      sources: [README, { name: "npm: vue-echarts", url: "https://www.npmjs.com/package/vue-echarts" }],
    },
    typescript: {
      value: "Built in",
      note: "Type definitions ship in the echarts package.",
      sources: [NPM, IMPORT],
    },
    accessibility: {
      value: "ARIA descriptions and decal patterns",
      note: "The aria option writes a chart description for screen readers, and decals add patterns beside color.",
      sources: [{ name: "ECharts handbook: accessibility", url: "https://echarts.apache.org/handbook/en/best-practices/aria/" }],
    },
    export: {
      value: "Image download built in",
      note: "The toolbox saves Canvas charts as PNG or JPG, and SVG-rendered charts as SVG.",
      sources: [{ name: "ECharts docs: toolbox saveAsImage", url: "https://echarts.apache.org/en/option.html#toolbox.feature.saveAsImage" }],
    },
    since: {
      value: "2013",
      note: "It began at Baidu in 2013 and entered the Apache Incubator in 2018.",
      sources: [ASF_NEWS, INCUBATOR],
    },
    maker: {
      value: "Apache Software Foundation",
      note: "An open community runs it at the ASF, which names Alibaba and Amazon among its users.",
      sources: [ASF_NEWS, REPO],
    },
    largeData: {
      value: "Progressive rendering and sampling",
      note: "Its docs say progressive rendering draws data in chunks, for anything from thousands to over 10 million items.",
      sources: [
        FEATURES,
        { name: "ECharts docs: progressive rendering", url: "https://echarts.apache.org/en/option.html#series-scatter.progressive" },
        { name: "ECharts docs: line sampling", url: "https://echarts.apache.org/en/option.html#series-line.sampling" },
      ],
    },
    size: {
      value: "387 KB min+gzip",
      note: "The whole echarts 6.1.0 package, measured by bundlejs; importing only the charts you use can cut it.",
      sources: [{ name: "bundlejs: echarts size", url: "https://bundlejs.com/?q=echarts" }, IMPORT],
    },
    hosting: {
      value: "Runs in your app",
      note: "It installs from npm, and maps draw from GeoJSON or SVG data that you register yourself.",
      sources: [IMPORT, GEO],
    },
  },
  strengths: [
    "It is free for commercial use under the Apache 2.0 license, and the Apache Software Foundation runs the project.",
    "One setting switches a chart between Canvas and SVG rendering.",
    "Progressive rendering lets it draw millions of data points.",
    "Specialized series such as Sankey diagrams and gauges come in the core package.",
  ],
  fusionFits: [
    "FusionCharts comes with over 2,000 ready-made maps, so there is no map data to find and register.",
    "FusionCharts includes a Gantt chart with milestones and task connectors, while ECharts builds Gantt-style views with its custom series.",
    "FusionCharts exports to PDF and XLSX, beyond the image formats the ECharts toolbox saves.",
  ],
  checked: "2026-12-24",
};
