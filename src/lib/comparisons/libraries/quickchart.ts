import type { LibraryEntry } from "@/lib/comparisons/types";

const HOME = { name: "QuickChart", url: "https://quickchart.io/" };
const REPO = { name: "GitHub: typpo/quickchart", url: "https://github.com/typpo/quickchart" };
const PRICING = { name: "QuickChart: pricing", url: "https://quickchart.io/pricing/" };
const DOCS = { name: "QuickChart docs", url: "https://quickchart.io/documentation/" };
const TYPES = { name: "QuickChart docs: chart types", url: "https://quickchart.io/documentation/chart-types/" };
const FAQ = { name: "QuickChart docs: FAQ", url: "https://quickchart.io/documentation/faq/" };
const POST = { name: "QuickChart docs: POST endpoint", url: "https://quickchart.io/documentation/usage/post-endpoint/" };
const CLIENT = { name: "GitHub: typpo/quickchart-js", url: "https://github.com/typpo/quickchart-js" };
const NPM = { name: "npm registry: quickchart-js", url: "https://registry.npmjs.org/quickchart-js/latest" };
const CONTACT = { name: "QuickChart: contact", url: "https://quickchart.io/contact/" };
const BLOG = {
  name: "Ian Webster: a replacement for Google Image Charts",
  url: "https://ianww.com/blog/2019/03/05/a-replacement-for-the-google-image-charts-api",
};

export const library: LibraryEntry = {
  slug: "quickchart",
  name: "QuickChart",
  tagline: "Chart.js images from a URL or API",
  kind: "open",
  website: "https://quickchart.io/",
  repo: "https://github.com/typpo/quickchart",
  logo: "/brand/libraries/quickchart.webp",
  intro:
    "We compare FusionCharts with QuickChart. Although QuickChart renders chart images on a server and FusionCharts draws interactive charts in the browser, both are widely used, and they differ in ways that matter when you choose. QuickChart is a quick way to put charts in emails and chat, while FusionCharts shines in interactive dashboards.",
  packages: { npm: ["quickchart-js"], github: "typpo/quickchart" },
  changelog: "https://github.com/typpo/quickchart/releases",
  facts: {
    licence: {
      value: "AGPL-3.0, or a commercial license",
      note: "QuickChart is dual licensed under the GNU AGPLv3 and a commercial license.",
      sources: [HOME, REPO],
    },
    cost: {
      value: "Free tier, plus paid plans",
      note: "Paid plans grant full commercial usage and lift the free tier's rate limit.",
      sources: [PRICING, FAQ],
    },
    support: {
      value: "Email support and a community forum",
      note: "The free plan comes with best-effort email support from the QuickChart team.",
      sources: [PRICING, CONTACT, { name: "QuickChart community forum", url: "https://community.quickchart.io/" }],
    },
    extendedSupport: {
      value: "Priority support on paid plans",
      note: "Enterprise adds a dedicated account manager and an uptime SLA.",
      sources: [PRICING, { name: "QuickChart: service level agreement", url: "https://quickchart.io/resources/SLA.pdf" }],
    },
    securityFixes: {
      value: "Published data security policy",
      note: "It covers dependency alerts and regular penetration tests of the hosted service.",
      sources: [{ name: "QuickChart: data security policy", url: "https://quickchart.io/security/" }],
    },
    consulting: {
      value: "Custom Enterprise setups",
      note: "Enterprise plans add custom fonts and a custom domain, and no separate consulting service is listed.",
      sources: [PRICING, { name: "QuickChart: contact sales", url: "https://quickchart.io/pricing/quote/" }],
    },
    rendering: {
      value: "Chart.js on a server, as images",
      note: "Each chart comes back as an image from one URL, ready for email or chat.",
      sources: [REPO, DOCS],
    },
    chartTypes: {
      value: "Chart.js types plus plugin charts",
      note: "Its chart types page adds plugin charts, such as Sankey diagrams and treemaps.",
      sources: [TYPES],
    },
    maps: {
      value: "Not included",
      note: "Its chart types page lists no map chart.",
      sources: [TYPES],
    },
    stock: {
      value: "Candlestick and OHLC via a plugin",
      note: "The chartjs-chart-financial plugin draws them for stock charts.",
      sources: [TYPES],
    },
    gantt: {
      value: "Not included",
      note: "Its chart types page lists no Gantt chart.",
      sources: [TYPES],
    },
    gauges: {
      value: "Built in, through plugins",
      note: "Radial gauges and speedometers come from Chart.js gauge plugins.",
      sources: [TYPES],
    },
    frameworks: {
      value: "Any language, by URL or client",
      note: "Its makers keep clients for JavaScript and Python, among others, and any language can build a chart URL.",
      sources: [{ name: "QuickChart docs: client libraries", url: "https://quickchart.io/documentation/usage/client-libraries/" }, CLIENT],
    },
    typescript: {
      value: "Types in the JavaScript client",
      note: "The quickchart-js client ships TypeScript type definitions.",
      sources: [CLIENT, NPM],
    },
    accessibility: {
      value: "Not documented",
      note: "Each chart is an image, so the page that shows it supplies the alt text.",
      sources: [DOCS, { name: "W3C WAI: complex images", url: "https://www.w3.org/WAI/tutorials/images/complex/" }],
    },
    export: {
      value: "PNG and SVG, plus PDF",
      note: "Its format option also returns JPG or WebP images.",
      sources: [DOCS, POST],
    },
    since: {
      value: "2019",
      note: "Ian Webster built and released it in March 2019, as Google turned off Image Charts.",
      sources: [BLOG, FAQ],
    },
    maker: {
      value: "Ian Webster, Alioth LLC",
      note: "Its creator, Ian Webster, is CEO of Alioth LLC, the company behind QuickChart.",
      sources: [PRICING, BLOG],
    },
    largeData: {
      value: "POST requests for large charts",
      note: "Sending a chart by POST avoids limits on URL length.",
      sources: [POST],
    },
    size: {
      value: "4.9 KB min+gzip client",
      note: "This is the quickchart-js client, measured by bundlejs, while charts render on the server.",
      sources: [{ name: "bundlejs: quickchart-js size", url: "https://bundlejs.com/?q=quickchart-js" }, NPM],
    },
    hosting: {
      value: "Hosted API or self-hosted Docker",
      note: "The hosted service deletes chart data once it renders, and the open-source Docker image runs on your own servers.",
      sources: [PRICING, REPO, { name: "Docker Hub: ianw/quickchart", url: "https://hub.docker.com/r/ianw/quickchart" }],
    },
  },
  statNotes: {
    downloads: "This counts the quickchart-js client, while the chart server runs as a hosted API or a self-hosted Docker image.",
    releases: "The count is for the quickchart-js client, while the release notes cover the chart server.",
  },
  strengths: [
    "One URL turns a chart into an image, which works in email and chat.",
    "It uses the Chart.js format, so there is no new chart format to learn.",
    "It is open source, and a Docker image lets teams host it themselves.",
    "Its hosted service has rendered over 4 billion charts, as its makers count them.",
  ],
  fusionFits: [
    "FusionCharts suits web apps that want charts people can explore right in the browser.",
    "Ready-made maps and Gantt charts come with FusionCharts, beside the standard chart types.",
    "FusionCharts also exports charts as images or PDF, so one library covers live views and reports.",
  ],
  checked: "2026-12-24",
};
