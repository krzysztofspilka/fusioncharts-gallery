import { ROUTES } from "@/lib/routes";
import { docHref } from "@/lib/docs/outline";
import { LINKS } from "@/lib/website/links";

/** Questions people ask while they build, each with a short answer and the page that says more. */
interface Answer {
  test: RegExp;
  text: string;
  link?: { label: string; href: string };
  /** It is an answer even to words that are not a question. */
  always?: boolean;
}

export const ANSWERS: readonly Answer[] = [
  { always: true, test: /^(?:help|what (?:can|do) you do|who are you|how does (?:this|it) work)\b/i, text: "I turn a request or pasted data into a chart. Then tell me what to change, such as the type or the colors." },
  { always: true, test: /\bdashboards?\b/i, text: "I draw one chart at a time. The dashboards show how several work together.", link: { label: "Browse the dashboards", href: ROUTES.dashboards } },
  { test: /\b(?:what|which|how many|list|all)\b.*\b(?:types?|kinds?) of (?:charts?|graphs?)\b|\b(?:what|which|how many)\b.*\bcharts?\b.*\b(?:available|have|support|exist|are there|offer)\b/i, text: "There are over 100 chart types. The gallery shows each one with its code.", link: { label: "Browse the charts", href: ROUTES.charts } },
  { test: /\b(?:csv|excel|xlsx?|spreadsheets?)\b/i, text: "Paste the rows here and I'll draw them. In your app, a few lines of code turn a CSV file into a chart.", link: { label: "See the CSV example", href: `${ROUTES.dataSources}/csv` } },
  { test: /\b(?:export|download|save)\b|\b(?:png|jpg|jpeg|pdf|svg|image)\b/i, text: "Set exportEnabled to 1. The chart then has a menu that saves it as an image or a PDF.", link: { label: "Read about exporting", href: LINKS.exporting } },
  { test: /\bdrill[ -]?(?:down|ing)?\b|\bclick(?:able|s|ing)?\b/i, text: "Give a data point a link, and a click on it opens the next chart.", link: { label: "See a drill-down chart", href: `${ROUTES.charts}/drill-down-column` } },
  { test: /\btool ?tips?\b|\bhover\b/i, text: "Set plotToolText to the words you want. Placeholders such as $label fill in for each point.", link: { label: "Open the docs", href: docHref("customization", "tooltips") } },
  { test: /\b(?:real[ -]?time|live data|stream(?:ing)?|web ?sockets?)\b/i, text: "Real-time charts take new values while they are on screen.", link: { label: "See a real-time chart", href: `${ROUTES.charts}/realtime-line` } },
  { test: /\b(?:react|angular|vue|svelte|next\.?js|nuxt|framework|typescript)\b/i, text: "Open the Code tab to get this chart for your framework. The integrations have a working project for each one.", link: { label: "Browse the integrations", href: ROUTES.integrations } },
  { test: /\b(?:pricing|licen[sc]\w*|free trial|trial)\b|\bhow much (?:does|is|do|for)\b|\bwhat (?:does|do) (?:it|this|fusioncharts) cost\b/i, text: "You can try FusionCharts free for 14 days. The pricing page compares the plans.", link: { label: "See pricing", href: ROUTES.pricing } },
  { test: /\b(?:accessib|screen reader|keyboard|wcag|508)\w*/i, text: "The accessibility extension lets people read a chart with a keyboard or a screen reader.", link: { label: "Read about accessibility", href: ROUTES.accessibility } },
  { test: /\b(?:private|privacy|secure|security|stored?|where does my data)\b/i, text: "Your words and data stay in this browser. Nothing you type here is sent anywhere.", link: { label: "Read about security", href: ROUTES.security } },
  { test: /\b(?:mcp|claude|cursor|copilot|skills?|assistant)\b/i, text: "The MCP server connects FusionCharts to the assistant you already use.", link: { label: "Set up the MCP server", href: ROUTES.aiMcp } },
  { test: /\bthemes?\b|\bbrand(?:ing)?\b|\bfonts?\b/i, text: "The Theme Editor lets you set colors and fonts, then gives you the code.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
];
