import { ROUTES } from "@/lib/routes";
import { BRANDS } from "@/lib/website/proof";
import type { Drawing } from "@/lib/ask/types";
import type { WebsitePage } from "@/lib/website/types";

/**
 * The free trial page. It has one goal, so nothing on it leads away: no menu, and every button goes to the form.
 *
 * What it follows, from Unbounce's report on SaaS pages and Evil Martians' study of 100 developer tools: the product
 * itself at the top, 250 to 725 easy words, few fields, and proof beside the button.
 */
export const TRIAL_FORM_ID = "start";
const START = { label: "Start my free trial", href: `#${TRIAL_FORM_ID}` };

export const TRIAL_PAGE: WebsitePage = {
  path: ROUTES.trial,
  title: "Free trial",
  description: "Try every FusionCharts chart and map free for 14 days. Shape a live chart on the page, then take its code with you.",
  hero: {
    heading: "Try every chart free for 14 days",
    line: "Start with this one. Make it yours, then take the code.",
    shape: "columns",
    actions: [START],
  },
  parts: [
    { kind: "brands", id: "used-by", heading: "28,000 companies build with FusionCharts", names: BRANDS },
    {
      kind: "points",
      id: "inside",
      heading: "It's all in the trial",
      items: [
        { title: "Over 100 chart types", text: "And over 2,000 maps. They all read the same kind of JSON." },
        { title: "Your framework", text: "Use React or Angular, or no framework at all. The chart stays the same." },
        { title: "Help from people", text: "Stuck on a first step? Our team helps you set up, at no cost." },
      ],
    },
    {
      kind: "points",
      id: "plan",
      heading: "Two weeks is plenty",
      items: [
        { title: "See a chart in your app", note: "Day 1", text: "Install the package, paste the code and refresh. That is the first chart done." },
        { title: "Swap in your own data", note: "Day 3", text: "Charts read plain JSON. If your server can send it, a chart can show it." },
        { title: "Show it to your team", note: "Day 14", text: "Put a real screen in front of people, then decide together." },
      ],
    },
    {
      kind: "quote",
      id: "customers",
      text: "Thank you for all your help!! This is what I call GREAT customer service.",
      name: "Ryan Jeffords",
      from: "Dell",
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "Do I need a credit card?", a: "No. You only tell us who you are and where to reach you." },
        { q: "Is anything held back in the trial?", a: "No. Every chart and map works. Charts carry a small trial mark until you add a license key." },
        { q: "What happens after 14 days?", a: "Pick a plan to go on, and add your key. That is one line of code, and nothing else in your app changes." },
        { q: "Does my data leave my app?", a: "No. Charts are drawn in your reader's browser, from the data your app gives them." },
        { q: "Can I use the trial in more than one app?", a: "The trial covers one app. Write to us if you need to test in more." },
      ],
    },
  ],
  closing: { heading: { first: "Your chart", second: "is waiting" }, line: "Free for 14 days. No credit card.", actions: [START] },
};

/** Pictures that drift past above "It's all in the trial", in two rows. Each is the real picture of a demo. */
export const TRIAL_PICTURES: readonly (readonly string[])[] = [
  ["advanced-sankey-diagram", "candlestick", "nightingale-rose", "heat-map", "stacked-column", "radar", "bubble-chart", "gantt"],
  ["packed-bubble", "time-series", "angular-gauge", "stacked-area", "chord-diagram", "box-plot", "sunburst", "funnel"],
];

/** The chart a visitor starts with. The World Bank's figures for 2025, in trillions of US dollars. */
export const TRIAL_CHART: Drawing = {
  from: "table",
  kind: "column",
  title: "The six largest economies",
  table: {
    dimension: "Country",
    labels: ["United States", "China", "Germany", "Japan", "United Kingdom", "India"],
    series: [{ name: "GDP in 2025", unit: { prefix: "$", suffix: "T" }, values: [30.77, 19.5, 5.12, 4.44, 4.01, 3.91] }],
  },
  sample: false,
  sources: [{ label: "World Bank, December 2026", href: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD" }],
  mode: "light",
  stacked: false,
  solid: false,
  smooth: false,
  order: null,
  top: null,
  values: true,
  legend: false,
  colors: null,
  line: null,
};
/** Its name once a number has changed, as the figures are then the visitor's own. */
export const TRIAL_CHART_OWN = "My first chart";

/** The second take on the page: the sign-up beside a wall of chart pictures, all on one screen. */
export const TRIAL_SPLIT = {
  heading: "See your first chart today",
  line: "Every chart and map, free for 14 days.",
  form: "Start your free trial",
  /** The wall, column by column. Each is the real picture of a demo. */
  wall: [
    ["advanced-sankey-diagram", "candlestick", "sunburst", "stacked-column", "heat-map", "radar", "angular-gauge", "gantt", "box-plot"],
    ["packed-bubble", "stacked-area", "nightingale-rose", "time-series", "chord-diagram", "column-3d", "bubble-chart", "voronoi-treemap", "donut-chart"],
  ],
} as const;
