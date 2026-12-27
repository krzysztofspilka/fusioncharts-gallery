import { ROUTES } from "@/lib/routes";
import { LEADING_BRANDS } from "@/lib/website/proof";
import type { WebsitePage } from "@/lib/website/types";

/**
 * The free trial page: the sign-up on the first screen beside a wall of chart pictures, then who uses FusionCharts, what
 * the trial has and what people ask. Every button on it goes to the form.
 *
 * What it follows, from Unbounce's report on SaaS pages and Evil Martians' study of 100 developer tools: the product
 * itself at the top, 250 to 725 easy words, few fields, and proof near the button.
 */
export const TRIAL_FORM_ID = "start";

export const TRIAL_PAGE: WebsitePage = {
  path: ROUTES.trial,
  title: "Free trial",
  description: "Try every FusionCharts chart and map free for 14 days. No credit card, and our team helps you with the first steps.",
  hero: {
    heading: "Start your 14-day trial",
    line: "Get every chart and map, and help from our team.",
    shape: "columns",
  },
  parts: [
    { kind: "brands", id: "used-by", heading: "28,000 companies build with FusionCharts", names: LEADING_BRANDS, still: true },
    {
      kind: "signs",
      id: "inside",
      heading: "What's in the trial?",
      items: [
        { sign: "charts", title: "Over 100 chart types", text: "From a simple column to a full project plan. They all read the same kind of JSON, so the second is easier than the first." },
        { sign: "maps", title: "Over 2,000 maps", text: "Start with the whole world and go down to a single region. Every map takes its colors from your data." },
        { sign: "stock", title: "Stock charts", text: "Show prices next to the news that moved them. People zoom from years to seconds without leaving the page." },
        { sign: "gauges", title: "Gauges and live charts", text: "Move a needle or a line the moment a new reading comes in. Your reader never has to refresh." },
        { sign: "export", title: "Dashboards as PDFs", text: "Turn a whole dashboard into one file, on a schedule if you like. It runs on your own servers." },
        { sign: "help", title: "Help from people", text: "Stuck on a first step? Write to our team, and we help you set up at no cost." },
      ],
    },
    {
      kind: "quotes",
      id: "customers",
      heading: "What customers say",
      items: [
        { text: "It had all the functionality we needed together with a nice look and feel.", name: "Dirk Paessler", from: "CEO of Paessler, the makers of PRTG Network Monitor" },
        { text: "Thank you for all your help!! This is what I call GREAT customer service.", name: "Ryan Jeffords", from: "Dell" },
      ],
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
  closing: { heading: { first: "See the shape", second: "of your data" }, line: "Free for 14 days. No credit card.", action: { label: "Try for free", href: `#${TRIAL_FORM_ID}` } },
};

/** Pictures that drift past under the customers, in two rows. Each is the real picture of a demo. */
export const TRIAL_PICTURES: readonly (readonly string[])[] = [
  ["advanced-sankey-diagram", "candlestick", "nightingale-rose", "heat-map", "stacked-column", "radar", "bubble-chart", "gantt"],
  ["packed-bubble", "time-series", "angular-gauge", "stacked-area", "chord-diagram", "box-plot", "sunburst", "funnel"],
];

/** The wall beside the form, column by column. Each is the real picture of a demo. */
export const TRIAL_WALL: readonly (readonly string[])[] = [
  ["advanced-sankey-diagram", "candlestick", "sunburst", "stacked-column", "heat-map", "radar", "angular-gauge", "gantt", "box-plot"],
  ["packed-bubble", "stacked-area", "nightingale-rose", "time-series", "chord-diagram", "column-3d", "bubble-chart", "voronoi-treemap", "donut-chart"],
];
