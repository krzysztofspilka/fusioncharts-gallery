import { chartHref } from "@/lib/catalog";
import { DATA_STORIES, dataStoryHref } from "@/lib/data-stories";
import { LOGOS } from "@/lib/menu";
import { ROUTES } from "@/lib/routes";
import { DEMOS, TRIAL } from "@/lib/website/links";
import { BRANDS } from "@/lib/website/proof";
import type { WebsitePage } from "@/lib/website/types";

export const HOME: WebsitePage = {
  path: ROUTES.home,
  title: "Home",
  description: "Charts and maps for enterprise apps, ready for the AI tools your team builds with.",
  hero: {
    heading: "The most complete data visualization for AI-driven web apps",
    line: "Over 100 chart types and 2,000 maps, made for data-heavy apps and the AI agents that build them for you.",
    shape: "ribbon",
    center: true,
    actions: [TRIAL, { label: "View dashboards", href: ROUTES.dashboards }],
    demos: [
      {
        slug: "stock-events-and-levels",
        label: "Trading",
        title: "The dollar in yen, and the news that moved it",
        notes: { T: "US tariffs", V: "Japan votes", J: "Japan buys yen", U: "Record day", R: "Rate rise" },
        // All of the height goes to the plots. Without the navigator a candlestick's tooltip throws, so the crosshair does its work.
        changes: { caption: {}, tooltip: { enabled: "0" }, navigator: { enabled: 0 }, legend: { enabled: 0 }, extensions: { standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } } },
      },
      {
        slug: "advanced-sankey-diagram",
        label: "Energy flow",
        title: "Sweden's energy in 2024, from source to use",
        changes: { chart: { chartBottomMargin: "32" } },
      },
      { orbit: true, slug: "space-station", label: "Live map", title: "A space station's path around the world" },
      { slug: "gantt-with-critical-path", label: "Project plan", title: "Artemis II in 2026, from the pad to the Moon" },
    ],
    brands: { line: "28,000 companies build with FusionCharts", names: BRANDS.slice(0, 16) },
  },
  parts: [
    {
      kind: "mosaic",
      id: "charts",
      heading: "Over 100 chart types",
      text: "They all read the same kind of JSON, so your second chart is easier than your first.",
      charts: ["bump-chart", "spiral-plot", "sunburst", "network-graph", "parliament-chart", "streamgraph"],
      link: { label: "Explore the charts", href: ROUTES.charts },
    },
    {
      kind: "feature",
      id: "maps",
      picture: { shape: "globe" },
      tone: "sky",
      heading: "Over 2,000 maps",
      text: "Start with the whole world and go down to a single region.",
      link: { label: "Open the map explorer", href: ROUTES.allMaps },
    },
    {
      kind: "feature",
      id: "time",
      picture: { chart: "half-a-million-points" },
      tone: "mint",
      heading: "A million points in one chart",
      text: "Zoom from years to seconds without leaving the browser.",
      link: { label: "See a time series", href: chartHref({ slug: "time-series" }) },
    },
    {
      kind: "feature",
      id: "ai",
      picture: { chart: "column-chart", ask: "Show me the highest peak on each continent" },
      tone: "rose",
      heading: "Your assistant knows our charts",
      text: "Connect it to FusionCharts, and it looks up the answer instead of guessing.",
      link: { label: "See FusionCharts for AI", href: ROUTES.ai },
    },
    {
      kind: "feature",
      id: "enterprise",
      picture: { papers: ["Security", "License agreement", "Accessibility"] },
      tone: "sun",
      heading: "Ready for your review",
      text: "Read our contract terms and security papers before you talk to anyone.",
      link: { label: "See what we publish", href: ROUTES.enterprise },
    },
    {
      kind: "logos",
      id: "frameworks",
      heading: "At home in your framework",
      text: "Use the wrapper made for your tools, or plain JavaScript.",
      items: LOGOS,
      link: { label: "Browse integrations", href: ROUTES.integrations },
    },
    {
      kind: "cards",
      id: "stories",
      heading: "See what numbers can say",
      text: "Real data, told with live charts that change as you read.",
      items: DATA_STORIES.slice(0, 3).map(({ slug, title, line }) => ({ title, text: line, href: dataStoryHref(slug) })),
      link: { label: "Read the data stories", href: ROUTES.dataStories },
    },
    {
      kind: "quote",
      id: "customers",
      text: "I am very glad Dell decided to purchase this product as your help has made it worth every penny.",
      name: "Ryan Jeffords",
      from: "Dell",
      link: { label: "Meet our customers", href: ROUTES.customers },
    },
  ],
  closing: {
    heading: { first: "Give your data", second: "a better flow" },
    line: "Try FusionCharts free for 14 days.",
    actions: [TRIAL, { label: "Open a playground", href: ROUTES.integrations }],
  },
};

export const PRODUCTS: WebsitePage = {
  path: ROUTES.products,
  title: "Products",
  description: "Six products in one suite: charts, maps, time series, gauges, statistical charts and whole-dashboard export.",
  hero: {
    heading: "One suite for every chart you need",
    line: "Six products come in every plan, and they all work the same way.",
    shape: "ring",
    actions: [TRIAL, { label: "See pricing", href: ROUTES.pricing }],
  },
  parts: [
    {
      kind: "feature",
      id: "fusioncharts",
      picture: { chart: "bar-chart-race" },
      heading: "FusionCharts",
      text: "The charts every app needs, from a simple column to a full project plan.",
      link: { label: "Meet FusionCharts", href: ROUTES.fusionCharts },
    },
    {
      kind: "feature",
      id: "fusionmaps",
      picture: { shape: "globe" },
      heading: "FusionMaps",
      text: "Over 2,000 maps that take color from your data. Need one of your own, such as a stadium? We can draw it for you.",
      link: { label: "Meet FusionMaps", href: ROUTES.fusionMaps },
    },
    {
      kind: "feature",
      id: "fusiontime",
      picture: { chart: "multi-panel-time-series" },
      heading: "FusionTime",
      text: "Time series from milliseconds to decades. As people zoom, the chart regroups the data to fit.",
      link: { label: "Meet FusionTime", href: ROUTES.fusionTime },
    },
    {
      kind: "feature",
      id: "fusionwidgets",
      picture: { chart: "angular-gauge" },
      heading: "FusionWidgets",
      text: "Gauges and live charts that move as new readings come in.",
      link: { label: "Try a live gauge", href: chartHref({ slug: "angular-gauge" }) },
    },
    {
      kind: "feature",
      id: "powercharts",
      picture: { chart: "box-plot" },
      heading: "PowerCharts",
      text: "Statistical charts for harder questions, such as where the outliers are.",
      link: { label: "Read a box plot", href: chartHref({ slug: "box-plot" }) },
    },
    {
      kind: "feature",
      id: "fusionexport",
      picture: { shape: "book" },
      heading: "FusionExport",
      text: "Turns a whole dashboard into a PDF, on a schedule if you like. It runs on your own servers.",
      link: { label: "Meet FusionExport", href: ROUTES.fusionExport },
    },
    {
      kind: "points",
      id: "beside",
      heading: "Works with what you have",
      items: [
        { title: "Your framework", text: "There are wrappers for popular frameworks such as React and Angular. Plain JavaScript works too.", link: { label: "Browse integrations", href: ROUTES.integrations } },
        { title: "Your data", text: "Load it from a file, an address or a live feed.", link: { label: "Browse data sources", href: ROUTES.dataSources } },
        { title: "Your brand", text: "Set your colors once in the Theme Editor, and export them as a theme.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
        { title: "Your tables", text: "FusionGrid puts a data table beside your charts, fed by the same data. It has a license of its own.", link: { label: "Meet FusionGrid", href: ROUTES.fusionGrid } },
      ],
    },
  ],
  closing: {
    heading: { first: "Try the whole suite", second: "free for 14 days" },
    line: "Every product is in the trial.",
    actions: [TRIAL, DEMOS],
  },
};
