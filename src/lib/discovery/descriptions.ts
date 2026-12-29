import { fitDescription, numberWord, opening } from "@/components/site/seo";
import { getContent } from "@/lib/catalog/content";
import { DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { DOCS_ROOT } from "@/lib/docs/outline";
import { ROUTES } from "@/lib/routes";
import { SOLUTIONS } from "@/lib/solutions";

/**
 * What search results say about the overviews and the tools, whose own lines are too short for it. A page and its Markdown
 * twin both take it from here. Every other page keeps its description beside its text.
 */
export const DESCRIPTIONS: Readonly<Record<string, string>> = {
  [ROUTES.showcase]: "The human story, from the young Earth to the Pale Blue Dot, told in live charts. Every one is a FusionCharts demo, with its code for your own app.",
  [ROUTES.charts]: "Every JavaScript chart type in FusionCharts, drawn live with real data where it exists. Open any demo to see its numbers and copy its code.",
  [ROUTES.stock]: "Stock and trading charts with the indicators traders read, from candlesticks to RSI. Each demo runs live, with its data and its code to copy.",
  [ROUTES.maps]: "Interactive JavaScript maps of the world, its countries and their regions. Browse over 2,000 of them, and copy the code that draws each one.",
  [ROUTES.allMaps]: "Search over 2,000 JavaScript maps by country or region. Each one shows its name in FusionCharts and the code that draws it.",
  [ROUTES.dashboards]: "Live JavaScript dashboards for fields from finance to energy, built with FusionCharts. Many replay real open data. Click around, then open the charts inside.",
  [ROUTES.themeEditor]: "Style a FusionCharts chart in your browser and watch it change. Then export a theme that gives every chart in your app the same look.",
  [ROUTES.solutions]: `How teams in ${numberWord(SOLUTIONS.length)} industries use FusionCharts, from banks to farms. Find your field, and try the live dashboards that show its work best.`,
  [DOCS_ROOT]: "FusionCharts guides with live examples you can edit, and the full API reference. Pick your framework, and draw your first chart in minutes.",
  [DYNAMIC_PATH]: "Pick the chart libraries on your shortlist and see them beside FusionCharts, row by row. Every answer is checked against a published source.",
};

/** A chart demo's description: the opening of its own text, then a few words on the page where there is room. */
export const demoDescription = (slug: string, real: boolean): string =>
  fitDescription(opening(getContent(slug)!.description), [real ? "See it live with real data, and copy its code." : "Try it live in your browser, and copy its code."]);
