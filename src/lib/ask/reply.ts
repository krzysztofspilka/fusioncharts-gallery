import { ANSWERS } from "@/lib/ask/answers";
import { aKind, change, KIND_NAME, leftOut, misfit, shortNumber } from "@/lib/ask/change";
import { mapFor } from "@/lib/ask/draw";
import { KNOWN, type Known } from "@/lib/ask/known";
import { isKnown, sampleTable } from "@/lib/ask/samples";
import { findData, toTable } from "@/lib/ask/table";
import type { Chart, Drawing, ExampleEntry, Kind, Reply, Table } from "@/lib/ask/types";
import { readAsk, type Ask } from "@/lib/ask/words";
import { ROUTES } from "@/lib/routes";
import { BUILDER } from "@/lib/website/builder";

/** What to ask for when a message has no chart in it. */
export const STARTERS: readonly string[] = ["Compare sales by region", ...BUILDER.tries];

const SAMPLES = "The numbers are samples, so paste yours to replace them.";
const upperFirst = (text: string) => text[0].toUpperCase() + text.slice(1);
/** A word of its own, such as "Penguins", inside a sentence. A longer phrase stays as it was typed. */
const lowerPlain = (text: string) => (/^[A-Z][a-z]+s$/.test(text) ? text.toLowerCase() : text);
const CHARTS_NAMED = /\b(?:charts?|graphs?|plots?|draw|show)\b/i;

/** Chart types with a shape of data all their own. The site's example shows each one with real data. */
const SPECIAL: readonly (readonly [RegExp, string])[] = [
  [/\b(?:share|stock) prices?\b|\bstock charts?\b|\bcandle ?sticks?\b|\bohlc\b/i, "candlestick"],
  [/\bgantt\b|\bproject (?:plan|timeline|schedule)\b/i, "gantt"],
  [/\btree ?-?maps?\b/i, "tree-map"],
  [/\bsun ?bursts?\b/i, "sunburst"],
  [/\bbox(?: |-)?(?:plots?|and)\b|\bwhiskers?\b|\boutliers?\b/i, "box-plot"],
  [/\bviolin\b/i, "violin-plot"],
  [/\bword ?-?clouds?\b/i, "word-cloud"],
  [/\bnetwork (?:graph|diagram|chart)s?\b/i, "network-graph"],
  [/\bvenn\b/i, "venn-diagram"],
  [/\bmarimekko\b|\bmekko\b/i, "marimekko"],
  [/\bbullet (?:graph|chart)s?\b/i, "bullet-graph"],
  [/\bspark ?lines?\b/i, "sparkline"],
  [/\bstream ?graphs?\b/i, "streamgraph"],
  [/\bwaffle\b/i, "waffle-chart"],
  [/\bbump charts?\b/i, "bump-chart"],
  [/\bslope (?:chart|graph)s?\b/i, "slope-chart"],
  [/\bdumb ?-?bells?\b/i, "dumbbell-chart"],
  [/\blolli ?pops?\b/i, "lollipop-chart"],
  [/\bwind ?-?roses?\b/i, "wind-rose"],
  [/\b(?:parliament|hemicycle)\b/i, "parliament-chart"],
  [/\bpopulation pyramids?\b/i, "population-pyramid"],
  [/\bpacked bubbles?\b/i, "packed-bubble"],
  [/\bbubbles?\b/i, "bubble"],
  [/\bcalendar\b/i, "calendar-heat-map"],
  [/\bglobe\b|\bsurprise me\b|\bsomething (?:cool|nice|fun|interesting|beautiful|special)\b/i, "choropleth-globe"],
  [/\btime series\b|\bmillion (?:points|rows)\b/i, "time-series"],
];

/** Which chart suits a question, in the order to check. */
const BEST: readonly (readonly [RegExp, Kind, string])[] = [
  [/\b(?:share|parts?|percent\w*|proportions?|split|breakdown|composition|whole)\b/i, "doughnut", "It shows how each part adds up to the whole. Keep it under seven slices."],
  [/\b(?:time|trends?|months?|monthly|years?|yearly|days?|daily|weeks?|weekly|growth|history)\b/i, "line", "The eye follows a line, so a change of direction stands out."],
  [/\b(?:correlat\w*|relationship|relate\w*|two (?:measures|variables|numbers))\b/i, "scatter", "Each dot is one pair of numbers, so a pattern shows as a slope."],
  [/\b(?:steps?|stages?|conversions?|drop ?-?offs?|pipelines?)\b/i, "funnel", "It shows how many are left after each step."],
  [/\b(?:flows?|from .+ to|moves?|paths?)\b/i, "sankey", "The width of each band is the size of the flow."],
  [/\b(?:countr\w*|places?|locations?|geograph\w*|states?|cit(?:y|ies))\b/i, "map", "People find a place on a map faster than in a list."],
  [/\b(?:targets?|goals?|progress|kpis?|single (?:number|value))\b/i, "gauge", "It shows one number and how far it has to go."],
  [/\b(?:rank\w*|long (?:names|labels)|many (?:items|categories))\b/i, "bar", "Bars leave room for long names, and the order is easy to read."],
  [/\b(?:compar\w*|categor\w*|regions?|products?|groups?|teams?)\b/i, "column", "The columns share one baseline, so the tallest is easy to spot."],
];
const ASKS_WHICH = /\b(?:which|what|best|right|good|recommend|suggest)\b.*\b(?:charts?|graphs?|visuali[sz]ations?)\b.*\b(?:for|to|shows?|works?|suits?)\b/i;
const ASKS = /^(?:so,? )?(?:how (?:do|can|to|would|should|much|many)|can (?:i|it|they|we|people)|could i|is|are|does|do|where|what|which|who|why|will)\b|\?$/i;
const HELLO = /^(?:hi|hello|hey|yo|good (?:morning|afternoon|evening))\b[\s!.,]*$/i;
const THANKS = /^(?:thanks?|thank you|great|perfect|nice|cool|awesome|ok(?:ay)?|good)\b[\s!.,\w]{0,12}$/i;
const CHANGES = /^(?:please )?(?:make|turn|change|sort|show|use|add|hide|remove|flip|set|give|put|move) (?:it|this|that|the)\b/i;
const NAMES = /\b(?:title|call it|name it|rename)\b/i;
const UNDO = /^(?:undo|go back|back|revert|previous)\b/i;

/** Words that say nothing about a subject, so an example is never offered for them alone. */
const PLAIN = new Set(
  "about across actual after against amount analysis annual area average bar bars budget based before between build business categories category change charts chart color colors column columns compare comparison cost costs count countries country create customer customers daily data diagram display draw each every first five four from global graph group have help into last like line lines make margin market markets month monthly more most number numbers orders over percent plot product products profit profits quarter quarterly region regional regions report revenue sales share show shows some split step team teams than that their them there these this those three time times total trend type types units users using value values visitors week weekly what when where which with world would year yearly years your".split(" "),
);
const content = (text: string) => [...new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((word) => !PLAIN.has(word)))];

/**
 * The site's example about the same subject: the one whose text has the most of the words that mean something, and at
 * least two thirds of them. A single word has to be all there is to go by, and stand in the example's name.
 */
function exampleAbout(message: string, sure: boolean, examples: readonly ExampleEntry[]): ExampleEntry | null {
  const words = content(message.replace(/\b(?:chart|graph|plot|diagram|map)s?\b/gi, " ")).map((word) => word.replace(/s$/, ""));
  if (words.length < (sure ? 2 : 1)) return null;
  const found = (text: string) => words.filter((word) => text.toLowerCase().includes(word)).length;
  if (words.length === 1) return examples.find(([, title]) => found(title)) ?? null;
  const scored = examples.map((entry) => ({ entry, score: found(`${entry[1]} ${entry[2]}`) })).filter(({ score }) => score >= (sure ? words.length : Math.max(2, (words.length * 2) / 3)));
  return scored.sort((a, b) => b.score - a.score)[0]?.entry ?? null;
}

function showExample([slug, title, about, href]: ExampleEntry, chart: Chart | null): Reply {
  return {
    text: `Here is one of our own examples, with real data. ${/[.?!]$/.test(about) ? about : `${about}.`}`,
    chart: { from: "example", slug, title, mode: chart?.mode ?? "light", href },
    link: { label: "Open the example", href },
    next: ["Switch to dark", "Compare sales by region"],
  };
}

const fresh = (table: Table, kind: Kind, title: string, mode: Chart["mode"]): Drawing => ({
  from: "table", kind, title, table, sample: false, mode, stacked: false, solid: false, smooth: false, order: null, top: null,
  // Numbers on every bar help while there are few of them.
  values: table.labels.length * table.series.length <= 12, legend: table.series.length > 1 || ["pie", "doughnut"].includes(kind), colors: null, line: null,
});

const TIMED = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun|q[1-4]|(?:19|20)\d\d|\d{1,2}[:/.-]\d{1,2}|week \d)/i;
const isTimed = ({ labels, dimension }: Table) => /^(?:year|quarter|month|week|day|date|time|hour)/i.test(dimension) || labels.filter((label) => TIMED.test(label)).length > labels.length * 0.8;

/** The chart that suits a table when its owner didn't name one. */
function suited(table: Table): Kind {
  const { labels, series, targets } = table;
  if (targets) return "sankey";
  if (labels.length === 1 && series.length === 1) return "gauge";
  if (isTimed(table) && labels.length > 2) {
    const [first, second] = series;
    return second && (first.unit.prefix !== second.unit.prefix || first.unit.suffix !== second.unit.suffix) ? "combo" : "line";
  }
  if (labels.length > 60 && series.length > 1) return "scatter";
  return labels.length > 10 || labels.some((label) => label.length > 16) ? "bar" : "column";
}

/** One thing worth saying about the reader's own numbers. */
function insight(drawing: Drawing): string {
  const { table } = drawing;
  const { labels, series: [{ name, values }] } = table;
  const rows = labels.flatMap((label, i) => (values[i] === null ? [] : [{ label, value: values[i] as number }]));
  if (rows.length < 2 || table.targets) return "";
  const of = table.series.length > 1 ? `${name} ` : "";
  if (isTimed(table)) {
    const [first, last] = [rows[0], rows.at(-1)!];
    const by = first.value ? Math.round(((last.value - first.value) / Math.abs(first.value)) * 100) : 0;
    const start = of ? upperFirst(of.trim()) : "It";
    return by === 0 ? `${start} ends where it began, at ${shortNumber(last.value, drawing)}.` : `${start} ${by > 0 ? "grew" : "fell"} ${Math.abs(by)}% from ${first.label} to ${last.label}.`;
  }
  const top = rows.reduce((a, b) => (b.value > a.value ? b : a));
  return `The highest ${of ? of.trim().toLowerCase() : "value"} is ${shortNumber(top.value, drawing)}, for ${top.label}.`;
}

function nextFor({ kind, table, stacked, sample }: Drawing): string[] {
  const many = table.series.length > 1;
  const own: Partial<Record<Kind, string[]>> = {
    column: many ? [stacked ? "Unstack it" : "Stack it", "Make it horizontal"] : ["Sort it", "Add an average line"],
    bar: many ? [stacked ? "Unstack it" : "Stack it", "Make it vertical"] : ["Sort it", "Show the top 5"],
    line: ["Make it smooth", "Make it an area chart"],
    area: many ? ["Stack it", "Make it a line chart"] : ["Make it smooth", "Make it a line chart"],
    pie: ["Make it a doughnut", "Show it as bars"],
    doughnut: ["Make it 3D", "Show it as bars"],
    map: ["Make it green", "Show it as bars"],
    scatter: ["Make it teal"],
    combo: ["Hide the values", "Make it a line chart"],
  };
  const list = own[kind] ?? (table.targets ? ["Make it a chord diagram"] : ["Show it as columns"]);
  const place = !["map", "gauge"].includes(kind) && !table.targets && table.labels.length > 2 && mapFor(table) ? ["Put it on a map"] : [];
  return [...place, ...list, ...(sample ? [] : ["Switch to dark"])].slice(0, 3);
}

function fromData(found: NonNullable<ReturnType<typeof findData>>, chart: Chart | null): Reply {
  const table = toTable(found.rows);
  if (!table) return { text: "I found rows, but no numbers in them. Paste at least one column of numbers.", next: [] };
  const rest = found.rest.trim();
  const ask = rest ? readAsk(rest) : null;
  const before = chart?.from === "table" ? chart : null;
  // Data on its own takes the look of the chart it replaces, when it is the same sort of data.
  const alike = before && !table.targets && isTimed(before.table) === isTimed(table);
  const kept = !ask?.sure && alike && !misfit(before.kind, { ...before, table }) ? before.kind : null;
  let kind = ask?.kind ?? kept ?? suited(table);
  const named = ask && (ask.sure || ask.open) && ask.measures[0] !== "Value";
  const title = named ? ask.title.replace(/ by (?:region|month|country|stage|skill)$/i, "") : table.dimension && table.series[0].name !== "Value" ? `${table.series[0].name}${table.series.length > 2 ? "" : table.series.length > 1 ? ` and ${table.series[1].name.toLowerCase()}` : ""} by ${table.dimension.toLowerCase()}` : "Your data";
  const drawing: Drawing = { ...fresh(table, kind, title, chart?.mode ?? "light"), ...(ask && { stacked: ask.stacked && table.series.length > 1, solid: ask.solid, smooth: ask.smooth }) };
  const why = misfit(kind, drawing);
  if (why) kind = suited(table);
  const shown: Drawing = { ...drawing, kind };
  const count = `${table.labels.length} ${table.labels.length === 1 ? "row" : "rows"}`;
  return { text: [why ? `${why} So here is ${aKind(kind)}.` : `Here is your data as ${aKind(kind)}, ${count} in all.`, leftOut(kind, shown), insight(shown)].filter(Boolean).join(" "), chart: shown, next: nextFor(shown) };
}

const SHARES = /\b(?:shares?|split|breakdown|proportions?|percentages? of|composition|mix|distribution of)\b/i;

/** A chart of sample numbers, for a request that came without data. */
function sample(message: string, ask: Ask, mode: Chart["mode"]): Drawing {
  const shares = SHARES.test(message) && !ask.timed && ask.measures.length === 1;
  const funnel = ask.kind === "funnel" || ask.kind === "pyramid";
  const kind = ask.kind ?? (shares ? "doughnut" : ask.timed ? "line" : ask.labels.length > 10 ? "bar" : "column");
  const measures = kind === "combo" && ask.measures.length < 2 ? [ask.measures[0], "Margin"] : ask.measures;
  // "iPhone and Android market share": a name alone is measured as the one that says how.
  const known = measures.find(isKnown);
  const named = sampleTable({ measures: measures.map((name) => (known && !isKnown(name) ? `${name} ${known}` : name)), dimension: ask.dimension, labels: ask.labels, timed: ask.timed, shares: shares || ["pie", "doughnut"].includes(kind), falling: funnel });
  const table = { ...named, series: named.series.map((s, i) => ({ ...s, name: measures[i] })) };
  return { ...fresh(table, misfit(kind, { table } as Drawing) ? "column" : kind, ask.title, mode), sample: true, stacked: ask.stacked && measures.length > 1, solid: ask.solid, smooth: ask.smooth };
}

const withSample = (drawing: Drawing, lead: string): Reply => ({ text: `${lead} ${SAMPLES}`, chart: drawing, next: nextFor(drawing) });

/** Published figures, in the type the reader named if it suits them. */
function fromKnown({ title, table, kind: own, text, sources, next }: Known, message: string, mode: Chart["mode"]): Reply {
  const drawing: Drawing = { ...fresh(table, own, title, mode), values: table.labels.length <= 10, sources };
  const wanted = readAsk(message).kind;
  const kind = wanted && !misfit(wanted, drawing) ? wanted : own;
  const last = Number(table.labels.at(-1));
  const beyond = (message.match(/\b20\d\d\b/g) ?? []).some((year) => Number(year) > last);
  return { text: [text, beyond && `The forecast ends in ${last}.`, leftOut(kind, drawing)].filter(Boolean).join(" "), chart: { ...drawing, kind }, ...(sources.length === 1 && sources[0].href && { link: { label: "See the source", href: sources[0].href } }), next: [...next] };
}

/** The answer to a message, given the chart on screen, the one before it and the site's examples. */
export function reply(message: string, { chart = null, before = null, examples = [] }: { chart?: Chart | null; before?: Chart | null; examples?: readonly ExampleEntry[] } = {}): Reply {
  const text = message.trim();
  const found = findData(text);
  if (found) return fromData(found, chart);

  if (HELLO.test(text)) return { text: "Hello. Describe a chart, or paste your data.", next: [...STARTERS.slice(0, 3)] };
  if (THANKS.test(text)) return { text: chart ? "Glad it helps. The Code tab has the chart for your framework." : "Any time. What should we chart?", next: chart ? [] : [...STARTERS.slice(0, 3)] };
  if (UNDO.test(text)) return before ? { text: "Here is the chart as it was.", chart: before, next: before.from === "table" ? nextFor(before) : [] } : { text: "There is nothing to undo yet.", next: [] };

  if (ASKS_WHICH.test(text)) {
    const best = BEST.find(([words]) => words.test(text.replace(ASKS_WHICH, (m) => m.replace(/^.*?\b(?:charts?|graphs?)\b/i, ""))));
    if (best) {
      const [, kind, why] = best;
      const ask = { ...readAsk(`${KIND_NAME[kind]} of sales`), kind };
      if (kind === "sankey") return showExampleOr("advanced-sankey-diagram", examples, chart, `Try ${aKind(kind)}. ${why}`);
      return withSample(sample("", ask, chart?.mode ?? "light"), `Try ${aKind(kind)}. ${why}`);
    }
  }
  const known = KNOWN.find(({ asks }) => asks(text));
  if (known && !(chart && (CHANGES.test(text) || NAMES.test(text)))) return fromKnown(known, text, chart?.mode ?? "light");

  const asked = ASKS.test(text);
  const answer = ANSWERS.find(({ test, always }) => (always || asked) && test.test(text));
  if (answer) return { text: answer.text, link: answer.link, next: [] };

  if (chart?.from === "table") {
    const changed = change(text, chart);
    if (changed) return { text: changed.said.join(" "), ...(changed.drawing !== chart && { chart: changed.drawing }), next: nextFor(changed.drawing) };
  } else if (chart) {
    const mode = /\bdark\b/i.test(text) ? "dark" : /\blight\b/i.test(text) ? "light" : null;
    if (mode) return { text: `It uses the ${mode} theme.`, chart: { ...chart, mode }, next: [mode === "dark" ? "Switch to light" : "Switch to dark", "Compare sales by region"] };
    if (CHANGES.test(text)) return { text: "That chart is one of our examples, so its code is the place to change it. Paste your own data, and I can change everything about the chart.", link: { label: "Open the example", href: chart.href }, next: [...STARTERS.slice(0, 2)] };
  }

  if (chart?.from === "table" && CHANGES.test(text)) return { text: "I don't know that change yet. You can change the type, the order, the colors or the title.", next: nextFor(chart) };

  const special = SPECIAL.find(([words]) => words.test(text));
  const example = special && examples.find(([slug]) => slug === special[1]);
  if (example) return showExample(example, chart);
  const ask = readAsk(text);
  const about = exampleAbout(text, ask.sure, examples);
  if (about) return showExample(about, chart);
  if (ask.open && !(asked && !CHARTS_NAMED.test(text))) return { text: `What should I split ${lowerPlain(ask.open)} by?`, next: ["month", "region", "product"].map((by) => `${upperFirst(ask.open!)} by ${by}`) };
  if (!ask.sure) return { text: "I didn't find a chart in that. Tell me what to measure and what to split it by, or paste your data.", link: { label: "Browse every chart type", href: ROUTES.charts }, next: [...STARTERS.slice(0, 3)] };
  const drawing = sample(text, ask, chart?.mode ?? "light");
  return withSample(drawing, `Here is ${aKind(drawing.kind)}.`);
}

function showExampleOr(slug: string, examples: readonly ExampleEntry[], chart: Chart | null, lead: string): Reply {
  const entry = examples.find(([name]) => name === slug);
  return entry ? { ...showExample(entry, chart), text: `${lead} This one shows real data.` } : { text: lead, next: [] };
}
