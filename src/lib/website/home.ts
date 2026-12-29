import { chartHref } from "@/lib/catalog";
import { DATA_STORIES, dataStoryHref } from "@/lib/data-stories";
import { ROUTES } from "@/lib/routes";
import { docs, LINKS, SALES, TRIAL } from "@/lib/website/links";
import { LEADING_BRANDS } from "@/lib/website/proof";
import { INDUSTRIES } from "@/lib/website/industries";
import { PLAN } from "@/lib/website/plan";
import { TRADING } from "@/lib/website/trading";
import type { WebsitePage } from "@/lib/website/types";

export const HOME: WebsitePage = {
  path: ROUTES.home,
  title: "Home",
  description: "A JavaScript library for visualizing data. It makes complex numbers clear, so your business can make better decisions. See over 100 charts and 2,000 maps.",
  hero: {
    heading: "The most complete data visualization for AI-driven web apps",
    line: "A JavaScript library for visualizing data. It makes complex numbers clear, so your business can make better decisions. Available for React, Angular, modern technologies and AI agents.",
    shape: "ribbon",
    center: true,
    actions: [TRIAL, { label: "See demos", href: ROUTES.charts }],
    demos: [
      TRADING,
      {
        slug: "advanced-sankey-diagram",
        label: "Energy flow",
        tone: "peach",
        title: "Sweden's energy in 2024, from source to use",
        changes: { chart: { chartBottomMargin: "32" } },
      },
      { orbit: true, slug: "space-station", label: "Live map", tone: "sky", title: "A space station's path around the world" },
      PLAN,
    ],
    brands: { line: "28,000 companies build with FusionCharts", names: LEADING_BRANDS },
  },
  parts: [
    {
      kind: "industries",
      id: "industries",
      heading: "Complex charts for every industry",
      items: INDUSTRIES,
      link: { label: "See all solutions", href: ROUTES.solutions },
    },
    { kind: "workbench", id: "developers", heading: "Built for the way you code", text: "Pick a feature, and watch the chart and its code change together." },
    {
      kind: "quote",
      id: "customers",
      text: "Visualizing data in the software is absolutely critical, and charting is at the core of this requirement.",
      name: "Scott O'Reilly",
      from: "Software Architect at Spider Strategies",
      link: { label: "Meet our customers", href: ROUTES.customers },
    },
    {
      kind: "assistant",
      id: "ai",
      heading: "Ask for a chart in plain words",
      text: "FusionDev AI turns your question or your data into a live chart. Refine it as you talk, then copy the code.",
      asks: [
        { ask: "How does the UK make its electricity?", answer: "Coal fell to zero by 2025, while wind and solar grew tenfold.", slug: "stacked-area", changes: { chart: { labelStep: "3" } } },
        { ask: "Compare the highest peaks by continent.", answer: "Everest in Asia is the highest, at 8,849 meters.", slug: "column-chart", changes: { chart: { chartBottomMargin: "34" } } },
        { ask: "What is the air on Mars made of?", answer: "Carbon dioxide makes up 95 percent of it.", slug: "donut-chart", changes: { chart: { showLabels: "0", showValues: "0", pieRadius: "80", doughnutRadius: "50" } } },
      ],
      action: { label: "Open FusionDev AI", href: LINKS.fusionDev },
      link: docs("ai", "overview", "Use your own assistant"),
    },
    {
      kind: "answers",
      id: "enterprise",
      heading: "Ready for your enterprise",
      text: "Your reviewers will have questions. Most of the answers are already public.",
      since: 2002,
      years: { title: "In business since 2002", text: "New versions keep coming, and each one has a public change log." },
      items: [
        { sign: "security", title: "Your data stays with you", text: "Charts draw in the browser. Drawing one sends us nothing.", href: ROUTES.security },
        { sign: "support", title: "Experts on your side", text: "Support comes with every plan. Enterprise plans get priority.", href: ROUTES.support },
        { sign: "accessibility", title: "Charts for everyone", text: "Over 50 chart types work with a keyboard and a screen reader.", href: ROUTES.accessibility },
        { sign: "license", title: "Terms in the open", text: "Read the agreements now. The price never depends on how many people see your charts.", href: ROUTES.licensing },
      ],
      links: [{ label: "See enterprise features", href: ROUTES.enterprise }, SALES],
    },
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
      kind: "cards",
      id: "stories",
      heading: "See what numbers can say",
      text: "Real data, told with live charts that change as you read.",
      items: DATA_STORIES.slice(0, 3).map(({ slug, title, line }) => ({ title, text: line, href: dataStoryHref(slug), story: slug })),
      link: { label: "Read the data stories", href: ROUTES.dataStories },
    },
  ],
  closing: {
    heading: { first: "Give your data", second: "a better flow" },
    line: "Try FusionCharts free for 14 days.",
    action: TRIAL,
  },
};

export const PRODUCTS: WebsitePage = {
  path: ROUTES.products,
  title: "Products",
  description: "Meet the six products in the FusionCharts suite, from JavaScript charts to PDFs of a whole dashboard. One license covers them all.",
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
      id: "fusionstock",
      picture: { chart: "multi-panel-time-series" },
      heading: "FusionStock",
      text: "Prices and time series, from milliseconds to decades. As people zoom, the chart regroups the data to fit.",
      link: { label: "Meet FusionStock", href: ROUTES.fusionStock },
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
        { title: "Your framework", text: "There are wrappers for popular frameworks such as React and Angular. Plain JavaScript works too.", link: { label: "See all frameworks", href: `${ROUTES.docs}/frameworks` } },
        { title: "Your data", text: "Load it from a file, an address or a live feed.", link: { label: "Find your data source", href: `${ROUTES.docs}/data/sources` } },
        { title: "Your brand", text: "Set your colors once in the Theme Editor, and export them as a theme.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
        { title: "Your tables", text: "FusionGrid puts a data table beside your charts, fed by the same data. It has a license of its own.", link: { label: "Meet FusionGrid", href: ROUTES.fusionGrid } },
      ],
    },
  ],
  closing: {
    heading: { first: "Try the whole suite", second: "free for 14 days" },
    line: "Every product is in the trial.",
    action: TRIAL,
  },
};
