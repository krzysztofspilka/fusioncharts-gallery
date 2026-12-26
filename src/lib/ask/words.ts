import { groupLabels, single, stepLabels, type Step } from "@/lib/ask/samples";
import type { Kind } from "@/lib/ask/types";

/** Reads what a request asks for: the chart type, what to measure, and what to split it by. */

/** Phrases that hold a chart word but don't name a chart. */
const NOT_A_CHART = /\b(?:product|bottom|top|assembly|business|target|goal|average|trend|base|time|dead|head)[ -]?lines?\b|\blines? of (?:business|code)\b|\bpipelines?\b|\bcash flows?\b|\broad ?maps?\b|\b(?:right|left|north|south) bars?\b/gi;

const KINDS: readonly (readonly [Kind, RegExp])[] = [
  ["combo", /\b(?:combo|combination|dual[- ]axis|two axes|(?:columns?|bars?) (?:and|with|plus) (?:an? )?lines?)\b/i],
  ["doughnut", /\b(?:dough?nuts?|donuts?|rings?)\b/i],
  ["pie", /\bpies?\b/i],
  ["funnel", /\bfunnels?\b/i],
  ["pyramid", /\bpyramids?\b/i],
  ["radar", /\b(?:radar|spider)\b/i],
  ["waterfall", /\bwaterfalls?\b/i],
  ["pareto", /\bpareto\b/i],
  ["heatmap", /\bheat ?-?maps?\b/i],
  ["sankey", /\bsankey\b|\bflow (?:chart|diagram)s?\b/i],
  ["chord", /\bchord\b/i],
  ["gauge", /\b(?:gauges?|dials?|speedometers?|meters?)\b/i],
  ["scatter", /\b(?:scatter(?: ?plots?)?|correlations?)\b/i],
  ["map", /\bmaps?\b/i],
  ["area", /\b(?:stacked|filled|smooth) area\b|\barea (?:chart|graph|plot)s?\b|\bas (?:an? )?areas?\b|\bareas\b/i],
  ["bar", /\b(?:bars?|horizontal(?:ly)?|sideways)\b/i],
  ["column", /\b(?:columns?|vertical(?:ly)?)\b/i],
  ["line", /\blines?\b|\btrend\b/i],
];

export function kindIn(text: string): Kind | null {
  const plain = text.replace(NOT_A_CHART, " ");
  return KINDS.find(([, words]) => words.test(plain))?.[0] ?? null;
}

const COUNT: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
export const countOf = (word: string): number | null => COUNT[word.toLowerCase()] ?? (Number.parseInt(word, 10) || null);
const COUNTS = `\\d{1,2}|${Object.keys(COUNT).join("|")}`;

const STEPS: readonly (readonly [Step, RegExp])[] = [
  ["hour", /\b(?:today|hourly|by hour|per hour|each hour|by the hour)\b/i],
  ["day", /\b(?:this week|daily|by day|per day|each day|by weekday|days? of the week)\b/i],
  ["week", /\b(?:weekly|by week|per week|each week|week by week)\b/i],
  ["month", /\b(?:monthly|by month|per month|each month|every month|month by month|month over month|over time|over the year|throughout the year|this year)\b/i],
  ["quarter", /\b(?:quarterly|by quarter|per quarter|each quarter)\b/i],
  ["year", /\b(?:yearly|annual|annually|by year|per year|each year|every year|year over year|over the years)\b/i],
];
const LAST = new RegExp(`\\b(?:(?:for|over|in|during|of|from) )?(?:the )?(?:last|past|previous) (${COUNTS}) (hour|day|week|month|quarter|year)s?\\b`, "i");
const TOP = new RegExp(`\\b(?:top|biggest|largest|best) (${COUNTS})\\b`, "i");
const YEAR = /\b(?:(?:in|for|during|of) )?((?:19|20)\d\d)\b/;
const BY = /\b(?:by|per|across|for (?:each|every)|in each|split by|grouped by|broken down by)\s+(?:the |our |my |all )?([a-z][a-z-]*(?: (?!as\b|in\b|with\b|for\b|over\b|and\b|on\b|to\b|using\b|from\b)[a-z][a-z-]*)?)/i;
const EACH = /\b(?:each|every) ([a-z][a-z-]*?)(?:'s|s'|’s) /i;

const LEAD = /^(?:hi|hello|hey|please|ok|okay|and|now|also|then|just|can you|could you|would you|will you|i'd like|i would like|i'd love|i want|i need|let's|lets|help me|try|to|see|have|get|me|us|create|make|draw|show|plot|build|generate|give|compare|display|visuali[sz]e|graph|put|track|turn|design|render|present|how (?:did|does|do|has|have|is|are|much|many)|what (?:is|are|was|were)|an?|the|our|my|your|some|new|simple|interactive|live|nice|beautiful|pretty|colou?rful|small|big|quick|basic)\b[\s,:]*/i;
const CHART_WORDS = /\b(?:charts?|graphs?|plots?|diagrams?|visuali[sz]ations?|dashboards?|pictures?)\b(?:\s+(?:of|for|showing|about|with|comparing|that shows|to show|from))?/gi;
const STYLE_WORDS = /\b(?:stacked|grouped|clustered|side by side|smooth|curved|3-?d|2-?d|horizontal|vertical|filled)\b/gi;
const KIND_WORDS = /\b(?:as|in|on|into|using|with|like)?\s*(?:an? |the )?\b(?:combo|combination|dual[- ]axis|dough?nuts?|donuts?|pies?|funnels?|pyramids?|radar|spider|waterfalls?|pareto|heat ?-?maps?|sankey|chord|gauges?|dials?|speedometers?|scatter(?: ?plots?)?|maps?|areas|bars?|columns?|lines?)\b(?:\s+(?:of|for|showing|about|comparing|that shows|to show))?/gi;
const AREA_WORDS = /\b(?:as )?(?:an? )?(?:area (?:chart|graph|plot)s?|(?:stacked|filled|smooth) area)\b(?:\s+(?:of|for|showing|with))?/gi;
const TAIL = /[\s,;:.?!-]+$|\b(?:chang(?:e|ed|es|ing)|grow(?:n|s|ing)?|grew|develop(?:ed|s)?|evolved?|look(?:s|ed)? like|please|thanks|thank you|on|by|for|of|in|as|with|and|to|from|at)\s*$/i;

const KNOWN_MEASURE = /\b(?:revenue|sales|income|profits?|earnings|costs?|spend(?:ing)?|budget|actuals?|forecast|expenses?|mrr|arr|turnover|prices?|margin|churn|conversions?|share|rates?|growth|visits?|visitors|views|sessions|users|customers|orders|downloads|sign-?ups|traffic|tickets|temperatures?|ratings?|scores?|employees|headcount|hires|uptime|inventory|stock|leads|calls|emails|hours|units|shipments|returns|complaints|incidents|bugs|deals|headcounts?|satisfaction|progress|goal)\b/i;

export interface Ask {
  kind: Kind | null;
  stacked: boolean;
  solid: boolean;
  smooth: boolean;
  /** What to measure, in the reader's own words. */
  measures: string[];
  dimension: string;
  labels: string[];
  timed: boolean;
  title: string;
  /** How much of the request was understood: without a split or a known measure it may not be about a chart at all. */
  sure: boolean;
  /** The thing they named, when they didn't say what to split it by. */
  open: string | null;
}

/** A name such as "iPhone" keeps its own capitals. */
const upperFirst = (text: string) => (/^[a-z][^A-Z\s]*(?:\s|$)/.test(text) ? text[0].toUpperCase() + text.slice(1) : text);
/** Only words known not to be names lose their capital, so "Poland" keeps it. */
const lowerFirst = (text: string) => (/^[A-Z][a-z]/.test(text) && KNOWN_MEASURE.test(text.split(" ")[0]) ? text[0].toLowerCase() + text.slice(1) : text);
const ADVERB: Record<Step, string> = { hour: "Hourly", day: "Daily", week: "Weekly", month: "Monthly", quarter: "Quarterly", year: "Yearly" };

function trim(text: string): string {
  let now = text.replace(/\s+/g, " ").trim();
  for (let before = ""; before !== now; ) {
    before = now;
    now = now.replace(LEAD, "").replace(TAIL, "").trim();
  }
  return now;
}

const AS_KIND = "(?:an? )?(columns?|bars?|lines?|areas?)(?: chart)?";
const COMBO = new RegExp(`^(.+?) as ${AS_KIND},? (?:and|with|plus) (.+?) as ${AS_KIND}\\b`, "i");

export function readAsk(message: string): Ask {
  const text = message.replace(/\s+/g, " ").trim();
  let kind = kindIn(text);
  const stacked = /\bstack(?:ed)?\b/i.test(text);
  const solid = /\b3-?d\b/i.test(text);
  const smooth = /\b(?:smooth|curved|spline)\b/i.test(text);

  const last = LAST.exec(text);
  const year = Number(YEAR.exec(text)?.[1]) || null;
  let step = (last?.[2].toLowerCase() as Step | undefined) ?? STEPS.find(([, words]) => words.test(text))?.[0] ?? null;
  const count = last ? countOf(last[1]) : null;

  const each = EACH.exec(text);
  const by = BY.exec(text);
  let group = by?.[1].toLowerCase() ?? each?.[1].toLowerCase() ?? null;
  const groupStep = group && STEPS.find(([name]) => single(group!) === name)?.[0];
  if (groupStep) {
    step = groupStep;
    group = null;
  }

  // What is left, once everything already understood is gone, is what to measure.
  let rest = text;
  const top = TOP.exec(text);
  for (const words of [TOP, LAST, YEAR, ...STEPS.map(([, w]) => w), BY]) rest = rest.replace(words, " ");
  if (each) rest = rest.replace(EACH, " ");
  const both = COMBO.exec(rest.replace(/\s+/g, " ").trim());
  let measures: string[];
  if (both) {
    const line = (word: string) => /^(?:line|area)/i.test(word);
    const [first, second] = [trim(both[1]), trim(both[3])];
    // The columns come first, on the left axis.
    measures = line(both[2]) && !line(both[4]) ? [second, first] : [first, second];
    kind = line(both[2]) === line(both[4]) ? (line(both[2]) ? "line" : "column") : "combo";
  } else {
    const named = trim(rest.replace(AREA_WORDS, " ").replace(CHART_WORDS, " ").replace(NOT_A_CHART, (m) => m.replace(/ /g, "\u00a0")).replace(KIND_WORDS, " ").replace(STYLE_WORDS, " ")).replace(/\u00a0/g, " ");
    measures = named
      .split(/\s+(?:vs\.?|versus|against|compared (?:to|with)|next to)\s+|\s*,\s*(?:and\s+)?|\s+and\s+/i)
      .map(trim)
      .filter((part) => part.length > 1)
      .slice(0, 4);
  }
  // "Top 10 products by revenue" measures revenue, and lists products.
  if (group && KNOWN_MEASURE.test(group) && measures.length === 1 && !KNOWN_MEASURE.test(measures[0])) [measures, group] = [[group], measures[0].toLowerCase()];
  measures = measures.map((name) => (name.length > 48 ? `${name.slice(0, 47).trimEnd()}…` : name));
  const known = measures.some((name) => KNOWN_MEASURE.test(name));
  const open = !kind && !group && !step && measures.length > 0 && !known ? measures[0] : null;
  const sure = Boolean(kind || group || step || known);

  if (measures.length === 0) measures = [kind === "gauge" ? "progress" : kind === "funnel" || kind === "pyramid" ? "people" : "value"];
  if (!group && !step) {
    if (kind === "map") group = "country";
    else if (kind === "funnel" || kind === "pyramid") group = "stage";
    else if (kind === "radar") group = "skill";
    else if (kind === "line" || kind === "area" || kind === "combo" || kind === "waterfall") step = "month";
    else if (kind !== "gauge") group = "region";
  }
  if (kind === "map" && group && !/^(?:region|countr|continent|state|market)/.test(group)) group = "country";
  if (kind === "map" && group && /^(?:region|market)/.test(group)) group = "country";

  const now = year ?? new Date().getFullYear();
  const all = step ? stepLabels(step, count, now) : group ? groupLabels(group) : ["Now"];
  const labels = top && !step ? all.slice(0, countOf(top[1]) ?? all.length) : all;
  const names = measures.map(upperFirst);
  const phrase = measures.map(lowerFirst).join(names.length === 2 ? " and " : ", ");
  const list = upperFirst(phrase);
  const when = last ? ` in the last ${last[1]} ${last[2].toLowerCase()}s` : year ? ` in ${year}` : "";
  const title = step && !last ? `${ADVERB[step]} ${phrase}${when}` : group && kind !== "funnel" ? `${list} by ${single(group)}${when}` : `${list}${when}`;
  return { kind, stacked, solid, smooth, measures: names, dimension: upperFirst(group ? single(group) : (step ?? "")), labels, timed: Boolean(step), title, sure, open };
}
