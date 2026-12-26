import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { SALES, TRIAL, docs } from "@/lib/website/links";
import type { Action, WebsitePage } from "@/lib/website/types";

/** The products' own pages, under /products. The overview is `PRODUCTS` in `home.ts`. */

const PRICES: Action = { label: "See pricing", href: ROUTES.pricing };
/** A link beside a feature to the page of the docs that explains it. */
const learn = (section: string, slug: string): Action => docs(section, slug, "Learn how");
const demo = (slug: string, label = "Try it"): Action => ({ label, href: chartHref({ slug }) });
const map = (slug: string, label = "Try it"): Action => ({ label, href: mapDemoHref(slug) });

export const FUSIONCHARTS: WebsitePage = {
  path: ROUTES.fusionCharts,
  title: "FusionCharts",
  description: "Over 100 chart types for web and mobile apps, from a simple column to a Sankey, all set up the same way.",
  hero: {
    heading: "Every chart your app needs",
    line: "Pick from over 100 types. They all read the same JSON, and they all look like one family.",
    shape: "columns",
    actions: [TRIAL, { label: "Explore the charts", href: ROUTES.charts }],
  },
  parts: [
    {
      kind: "live",
      id: "live",
      slug: "drill-down-column",
      heading: "Click a column",
      text: "The chart opens what is behind it: every solar eclipse of that century, by type.",
      link: demo("drill-down-column", "See how it's built"),
    },
    {
      kind: "points",
      id: "features",
      heading: "Built into every chart",
      items: [
        { title: "Drill down", text: "One click opens the chart behind a point. You can go as many levels deep as you like.", link: demo("drill-down-column") },
        { title: "Zoom and pan", text: "People drag across a busy chart to look closer.", link: demo("zoom-line") },
        { title: "Target lines", text: "Draw a goal or a limit, and everyone sees who passed it.", link: demo("column-with-target-line") },
        { title: "Labels in your format", text: "Shorten large numbers to 2K or 2M, with the separators your readers expect.", link: demo("data-labels") },
        { title: "Notes on the chart", text: "Place text and shapes right beside the data they explain.", link: demo("stock-events-and-levels") },
        { title: "Your colors", text: "Set them once in a theme, and add your logo if you like.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
        { title: "Live legends", text: "People click a name in the legend to hide it, and the chart fits itself to the rest.", link: demo("multi-series-column") },
        { title: "Export", text: "People save the chart as a picture, or its data as a spreadsheet.", link: learn("export", "in-the-browser") },
        { title: "Events", text: "Run your own code when someone clicks or points at the chart.", link: learn("interactivity", "events") },
      ],
    },
    {
      kind: "code",
      id: "start",
      heading: "A first chart in 15 minutes",
      text: "Install one package, and describe the chart in JSON.",
      samples: [
        {
          label: "JavaScript",
          lead: "After npm install fusioncharts, this draws a column chart in the element with the id \"chart\".",
          lang: "js",
          code: `import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaLight from "fusioncharts/themes/fusioncharts.theme.nova-light";

Charts(FusionCharts);
NovaLight(FusionCharts);

new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: "400",
  dataFormat: "json",
  dataSource: {
    chart: { caption: "Moons by planet", theme: "nova-light" },
    data: [
      { label: "Earth", value: "1" },
      { label: "Mars", value: "2" },
      { label: "Neptune", value: "16" },
    ],
  },
}).render();`,
        },
      ],
      link: docs("getting-started", "quick-start"),
    },
    {
      kind: "names",
      id: "stack",
      heading: "Fits the stack you have",
      text: "Each of these has a guide and a live demo.",
      names: ["React", "Angular", "Vue", "Svelte", "jQuery", "Ember", "React Native", "Blazor", "PHP", "Java", "ASP.NET", "Django", "Ruby on Rails"],
      link: { label: "Browse all integrations", href: ROUTES.integrations },
    },
    {
      kind: "quote",
      id: "quote",
      text: "There are very few software tools or products I have worked with over the years which have been as powerful and easy to use as FusionCharts.",
      name: "Mike McColl",
      from: "FooTelePros",
    },
  ],
  closing: {
    heading: { first: "Draw your first chart", second: "today" },
    line: "The trial has every chart, and it's free for 14 days.",
    actions: [TRIAL, PRICES],
  },
};

export const FUSIONSTOCK: WebsitePage = {
  path: ROUTES.fusionStock,
  title: "FusionStock",
  description: "FusionStock draws prices the way traders read them, with indicators, levels and events on one time axis.",
  hero: {
    heading: "Stock charts traders already know",
    line: "Draw prices the way trading apps do, with the indicators people look for first.",
    shape: "candles",
    actions: [TRIAL, { label: "Browse the stock charts", href: ROUTES.stock }],
  },
  parts: [
    {
      kind: "live",
      id: "live",
      slug: "technical-analysis-dashboard",
      heading: "One price, read three ways",
      text: "The US dollar in yen, with two indicators below it. Move the handles under the chart to pick your own dates.",
      link: demo("technical-analysis-dashboard", "See how it's built"),
    },
    {
      kind: "points",
      id: "features",
      heading: "Everything a trading screen needs",
      items: [
        { title: "Candles and bars", text: "Show each day's open, high, low and close, with volume in a panel below.", link: demo("stock-chart-with-volume") },
        { title: "Indicators", text: "Start from ready examples, such as Bollinger Bands and MACD.", link: demo("bollinger-bands") },
        { title: "Events and levels", text: "Mark a rate decision or a support level right on the price.", link: demo("stock-events-and-levels") },
        { title: "Days, weeks or months", text: "Daily prices group into weekly candles as people zoom out.", link: demo("weekly-data-grouping") },
        { title: "Fair comparisons", text: "Start several investments from the same point to see which did best.", link: demo("performance-comparison") },
        { title: "Live prices", text: "New candles join the chart as they arrive.", link: demo("real-time-candlestick") },
      ],
    },
    {
      kind: "feature",
      id: "styles",
      picture: { chart: "renko-chart" },
      heading: "More than candlesticks",
      text: "Renko and Kagi charts leave time out, so only the moves that matter are left.",
      link: demo("renko-chart", "See a Renko chart"),
    },
    {
      kind: "points",
      id: "desk",
      heading: "From one chart to a whole desk",
      items: [
        { title: "Trading Desk", text: "A full market terminal, built with these charts.", link: { label: "Open the dashboard", href: dashboardHref("trading-desk") } },
        { title: "Built on FusionTime", text: "Years of prices stay quick to zoom, because the same engine draws them.", link: { label: "Meet FusionTime", href: ROUTES.fusionTime } },
      ],
    },
  ],
  closing: {
    heading: { first: "Put your prices", second: "on screen" },
    line: "The stock charts are in every FusionCharts plan, and in the free trial.",
    actions: [TRIAL, PRICES],
  },
};

export const FUSIONTIME: WebsitePage = {
  path: ROUTES.fusionTime,
  title: "FusionTime",
  description: "FusionTime draws time series and stock charts that stay quick with millions of points, on any screen.",
  hero: {
    heading: "Millions of points, one smooth chart",
    line: "FusionTime shows years of data at a glance, and people zoom in to the moment they want.",
    shape: "candles",
    actions: [TRIAL, { label: "Try a live chart", href: "#live" }],
  },
  parts: [
    {
      kind: "live",
      id: "live",
      slug: "multi-panel-time-series",
      heading: "Drag to look closer",
      text: "Six months of the Moon, on one time axis. Move the handles under the chart to pick your own dates.",
      link: demo("multi-panel-time-series", "See how it's built"),
    },
    {
      kind: "points",
      id: "features",
      heading: "Made for exploring time",
      items: [
        { title: "Groups points for you", text: "Zoomed out, it groups readings into days or months. Zoomed in, every reading is there.", link: demo("half-a-million-points", "See half a million points") },
        { title: "The whole story below", text: "A small chart underneath always shows the full range, so nobody gets lost.", link: learn("fusiontime", "time-navigator") },
        { title: "Quick ranges", text: "One click shows the last month or quarter. People can type exact dates too.", link: learn("fusiontime", "time-navigator") },
        { title: "Panels that move together", text: "Compare measures with different units. One tooltip reads them all.", link: learn("fusiontime", "several-series") },
        { title: "Events on the axis", text: "Mark a launch or a holiday where it happened, with a note to point at.", link: demo("time-series-with-events") },
        { title: "Gaps stay gaps", text: "Where a reading is missing, the line breaks instead of guessing.", link: learn("fusiontime", "data-and-dates") },
      ],
    },
    {
      kind: "feature",
      id: "browser",
      picture: { chart: "large-time-series" },
      heading: "No trip back to the server",
      text: "Give it the data once. It filters and groups in the browser, whether your readings are milliseconds or years apart.",
      link: docs("fusiontime", "first-chart"),
    },
    {
      kind: "points",
      id: "stock",
      heading: "At home on the trading floor",
      items: [
        { title: "Candles and bars", text: "Draw prices as candlesticks or OHLC bars, with volume in a panel below.", link: demo("stock-chart-with-volume") },
        { title: "Every kind of plot", text: "Lines and columns share one time axis, and you can stack them.", link: { label: "Browse the stock charts", href: ROUTES.stock } },
      ],
    },
  ],
  closing: {
    heading: { first: "Bring your longest", second: "time series" },
    line: "FusionTime is in every FusionCharts plan, and in the free trial.",
    actions: [TRIAL, PRICES],
  },
};

export const FUSIONMAPS: WebsitePage = {
  path: ROUTES.fusionMaps,
  title: "FusionMaps",
  description: "Over 2,000 maps that take their color from your data, from the whole world to a single county.",
  hero: {
    heading: "Put your data on the map",
    line: "Over 2,000 maps are ready to draw, from the whole world to a single county.",
    shape: "globe",
    actions: [TRIAL, { label: "Browse every map", href: ROUTES.allMaps }],
  },
  parts: [
    {
      kind: "live",
      id: "live",
      slug: "diverging-choropleth",
      heading: "Color says it first",
      text: "Sample rent changes, state by state. Point at a state to read its number.",
      link: map("diverging-choropleth", "See how it's built"),
    },
    {
      kind: "points",
      id: "features",
      heading: "More than colored shapes",
      items: [
        { title: "Go deeper", text: "Click a continent, and its own map opens with every country.", link: map("drill-down-map") },
        { title: "Mark a place", text: "Put circles or your own icons at exact locations.", link: map("icon-map") },
        { title: "Connect places", text: "Draw the lines between them, such as shipping routes.", link: map("route-map") },
        { title: "Say it your way", text: "Change any label, and choose what the tooltip says.", link: learn("fusionmaps", "data") },
        { title: "Show only what matters", text: "Draw the regions you need, and leave out the rest.", link: learn("fusionmaps", "data") },
        { title: "Link it to a chart", text: "A click on a region can open the chart behind it.", link: learn("fusionmaps", "drill-down") },
      ],
      link: { label: "See the map examples", href: ROUTES.maps },
    },
    {
      kind: "feature",
      id: "custom",
      picture: { shape: "ring" },
      heading: "Need a map nobody has drawn?",
      text: "We can make it for you. It doesn't have to be a country: a stadium or a plane's seats work too.",
      link: { label: "Tell us what you need", href: ROUTES.contact },
    },
  ],
  closing: {
    heading: { first: "Find your map", second: "and color it in" },
    line: "Every map is in the free trial.",
    actions: [TRIAL, PRICES, docs("fusionmaps", "overview")],
  },
};

export const FUSIONGRID: WebsitePage = {
  path: ROUTES.fusionGrid,
  title: "FusionGrid",
  description: "FusionGrid is a JavaScript data grid that reads the same data as your charts, with sorting and search built in.",
  hero: {
    heading: "The table that goes with your charts",
    line: "FusionGrid is a data grid that reads the same data table as your charts.",
    shape: "weave",
    actions: [{ label: "Try it live", href: "#live" }, TRIAL],
  },
  parts: [
    {
      kind: "grid",
      id: "live",
      heading: "Try it on real medals",
      text: "These teams won the most at the Paris 2024 Olympics. On a computer, click a heading to sort. On a phone, each row is a card.",
      data: "It shows the 22 teams with the most medals at the Paris 2024 Olympics, from the IOC and Olympedia",
    },
    {
      kind: "points",
      id: "features",
      heading: "Small to add, ready for a lot",
      items: [
        { title: "Large data", text: "Very long tables stay quick, and they don't weigh the browser down.", link: learn("fusiongrid", "options") },
        { title: "Filters", text: "People narrow a column down by its values, or by a rule they set.", link: learn("fusiongrid", "sort-filter-search") },
        { title: "Pages", text: "Choose how many rows a page has, and how people move between pages.", link: learn("fusiongrid", "options") },
        { title: "Column groups", text: "Put related columns under one heading, as deep as you need.", link: learn("fusiongrid", "columns") },
        { title: "Selection", text: "Let people pick rows, then act on them in your own code.", link: learn("fusiongrid", "select-rows") },
        { title: "Live updates", text: "When the data changes, the grid follows.", link: learn("fusiongrid", "update") },
        { title: "Export", text: "Save the table for Excel, or as a CSV file.", link: learn("fusiongrid", "export") },
        { title: "Phones", text: "On a small screen, each row becomes a card.", link: learn("fusiongrid", "options") },
        { title: "Your framework", text: "There are components for Angular and React. Vue has one too.", link: learn("fusiongrid", "frameworks") },
      ],
    },
    {
      kind: "code",
      id: "start",
      heading: "A grid in a few lines",
      text: "Describe the columns first, then add the rows.",
      samples: [
        {
          label: "JavaScript",
          lead: "After npm install fusiongrid, this draws a grid in the element with the id \"grid\".",
          lang: "js",
          code: `import FusionGrid from "fusiongrid";
import "fusiongrid/dist/fusiongrid.css";

const schema = [{ name: "Team" }, { name: "Gold", type: "number" }];
const data = [
  ["United States", 40],
  ["China", 40],
  ["Japan", 20],
];

const store = new FusionGrid.DataStore();
const table = store.createDataTable(data, schema);

const grid = new FusionGrid(document.getElementById("grid"), table, {
  defaultColumnOptions: { sortable: true },
});
grid.render();`,
        },
      ],
      link: docs("fusiongrid", "overview"),
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "Is FusionGrid part of my FusionCharts plan?", a: "No. FusionGrid is a product of its own, with a separate license for each developer." },
        { q: "Can I try it before I buy?", a: "Yes. The trial has every feature. It shows a small mark below the grid, which goes away with a license." },
        { q: "Which browsers does it work in?", a: "All modern ones, on computers and on phones." },
      ],
    },
  ],
  closing: {
    heading: { first: "Give your charts", second: "a table to match" },
    line: "Try FusionGrid now, and talk to us when you need a license.",
    actions: [TRIAL, SALES, PRICES],
  },
};

export const FUSIONEXPORT: WebsitePage = {
  path: ROUTES.fusionExport,
  title: "FusionExport",
  description: "FusionExport turns a whole live dashboard into a PDF or an image, on your own servers and on your schedule.",
  hero: {
    heading: "Your whole dashboard, in one file",
    line: "FusionExport turns a live dashboard into a PDF or an image, just as people see it.",
    shape: "book",
    actions: [TRIAL, { label: "See the code", href: "#start" }],
  },
  parts: [
    {
      kind: "live",
      id: "live",
      slug: "mini-chart-grid",
      heading: "Twelve charts, one page",
      text: "FusionExport saves a page like this as one file, with every chart in its place.",
      link: { label: "Browse whole dashboards", href: ROUTES.dashboards },
    },
    {
      kind: "points",
      id: "features",
      heading: "From the screen to the inbox",
      items: [
        { title: "Any chart library", text: "It works with FusionCharts and with every other JavaScript charting library.", link: learn("fusionexport", "dashboards") },
        { title: "On your servers", text: "You run it behind your own firewall, on Linux or Windows. Mac works too.", link: learn("fusionexport", "installation") },
        { title: "On a schedule", text: "Make the weekly report at night, and email it to each person.", link: learn("fusionexport", "languages") },
        { title: "With your brand", text: "Add a logo or a table while it exports, even if the page has none.", link: learn("fusionexport", "dashboards") },
        { title: "Where you want it", text: "Send the files to Amazon S3 or to an FTP server.", link: learn("fusionexport", "storage") },
        { title: "In your format", text: "Choose PDF for a report, or PNG for a slide.", link: learn("fusionexport", "output") },
      ],
    },
    {
      kind: "code",
      id: "start",
      heading: "A few lines of code",
      text: "Pass your charts and a page to put them on.",
      samples: [
        {
          label: "Node.js",
          lead: "With the FusionExport server running, this saves a dashboard next to your code.",
          lang: "js",
          code: `const path = require("path");
const { ExportManager, ExportConfig } = require("fusionexport-node-client");

const config = new ExportConfig();
config.set("chartConfig", path.join(__dirname, "charts.json"));
config.set("templateFilePath", path.join(__dirname, "dashboard.html"));
config.set("type", "pdf");

new ExportManager()
  .export(config, ".", true)
  .then((files) => files.forEach((file) => console.log(file)))
  .catch((error) => console.error(error));`,
        },
      ],
      link: docs("fusionexport", "installation"),
    },
    {
      kind: "names",
      id: "languages",
      heading: "Works from your language",
      text: "Each one has an SDK, and there is a command line tool too.",
      names: ["Node.js", "Java", "C#", "PHP", "Python"],
    },
  ],
  closing: {
    heading: { first: "Send the dashboard", second: "not a screenshot" },
    line: "FusionExport is in every FusionCharts plan, and in the free trial.",
    actions: [TRIAL, PRICES],
  },
};

export const LENS: WebsitePage = {
  path: ROUTES.lens,
  title: "FusionLens",
  description: "FusionLens adds an analysis toolbar and a chat to your charts. It works out every answer in the browser.",
  hero: {
    heading: "Ask your chart a question",
    line: "Coming soon: an analysis toolbar and a chat for the charts your app already has. Every answer shows its working.",
    shape: "bloom",
    actions: [{ label: "See an answer", href: "#chat" }, { label: "Talk to us about Lens", href: ROUTES.contact }],
  },
  parts: [
    {
      kind: "picture",
      id: "chat",
      heading: "The answer sits beside the chart",
      text: "Type a question the way you'd ask a colleague. Lens reads the chart and replies in a sentence.",
      image: {
        src: "/products/lens-chat.webp",
        width: 1600,
        height: 895,
        alt: "A column chart of sample media spend, with the FusionLens toolbar above it and the chat on its right. Asked which channel added most to the increase, Lens answers that spend grew $15,800, with Paid social up $18,500.",
      },
    },
    {
      kind: "points",
      id: "kinds",
      heading: "You always know what kind of number it is",
      text: "Every answer carries one of three labels.",
      items: [
        { title: "Checked", text: "Exact math on the values in the chart, such as a change between two dates." },
        { title: "Statistic", text: "An exact figure that rests on a method, such as an average. Lens names the method." },
        { title: "Estimate", text: "A model's best guess, such as a forecast. It always comes with a range." },
      ],
    },
    {
      kind: "picture",
      id: "working",
      heading: "Open the working",
      text: "One click shows the values behind a sentence, and how they add up to it.",
      image: {
        src: "/products/lens-working.webp",
        width: 1600,
        height: 907,
        alt: "The same chart with a FusionLens panel open. Under the answer, it adds up the September total and the October total, value by value, and takes one from the other.",
      },
    },
    {
      kind: "points",
      id: "limits",
      heading: "It says when it can't know",
      text: "Lens answers from the values it has. When a question needs more, it says what is missing.",
      items: [
        { title: "A cause", text: "The data can show that sales fell. It can't prove why." },
        { title: "A what-if", text: "What would have happened isn't in the rows, so Lens doesn't make it up." },
        { title: "A missing detail", text: "If the data has no stores, Lens won't split a total by store." },
      ],
    },
    {
      kind: "points",
      id: "where",
      heading: "Works with what is on the page",
      items: [
        { title: "Your charts", text: "Add one script, and Lens finds the charts it supports, also the ones drawn later." },
        { title: "Your tables", text: "It reads an HTML table the same way." },
        { title: "Your rows", text: "Hand it plain data, and it draws a chart with the toolbar on top." },
        { title: "Your privacy", text: "It runs in the browser. Nothing leaves the page unless you connect an AI service of your own." },
      ],
    },
  ],
  closing: {
    heading: { first: "Let your charts", second: "answer back" },
    line: "Tell us about your charts, and we'll show you Lens on them.",
    actions: [{ label: "Talk to us about Lens", href: ROUTES.contact }, { label: "See FusionCharts for AI", href: ROUTES.ai }, PRICES],
  },
};
