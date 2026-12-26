import { average, HAS_AXES, mapFor } from "@/lib/ask/draw";
import { readNumber } from "@/lib/ask/table";
import { countOf, kindIn } from "@/lib/ask/words";
import type { Drawing, Kind } from "@/lib/ask/types";

/** Changes to the chart on screen, such as "make it horizontal" or "sort it", and what to say about each. */

const COLORS: Record<string, string> = {
  purple: "#8b6cff",
  violet: "#8b6cff",
  blue: "#4f8cff",
  navy: "#3355c4",
  teal: "#28d9c5",
  turquoise: "#28d9c5",
  cyan: "#38c6f4",
  green: "#3dd68c",
  lime: "#a3d93b",
  yellow: "#f7c948",
  gold: "#e0b040",
  orange: "#ff9f43",
  red: "#ff5c6c",
  pink: "#ff6b9d",
  magenta: "#e052c4",
  gray: "#9aa3b5",
  grey: "#9aa3b5",
};
const COLOR = new RegExp(`#[0-9a-f]{6}\\b|\\b(?:${Object.keys(COLORS).join("|")})\\b`, "gi");

export const KIND_NAME: Record<Kind, string> = {
  column: "column chart",
  bar: "bar chart",
  line: "line chart",
  area: "area chart",
  combo: "column and line chart",
  pie: "pie chart",
  doughnut: "doughnut chart",
  funnel: "funnel",
  pyramid: "pyramid",
  radar: "radar chart",
  waterfall: "waterfall chart",
  pareto: "Pareto chart",
  heatmap: "heat map",
  scatter: "scatter plot",
  sankey: "Sankey diagram",
  chord: "chord diagram",
  gauge: "gauge",
  map: "map",
};
export const aKind = (kind: Kind): string => `${/^[aeiou]/.test(KIND_NAME[kind]) ? "an" : "a"} ${KIND_NAME[kind]}`;

/** Words that start a new chart, even with one on screen. */
const NEW = /^(?:please )?(?:create|draw|plot|build|generate|new|start over with)\b|\bnew chart\b/i;
/** Words about the chart on screen. */
const THIS = /\b(?:it|this|that|them|these|the (?:chart|graph|bars?|columns?|lines?|slices?|legend|labels?|values?|numbers?|title|colou?rs?|theme|background))\b/i;

/** Types that draw one column of numbers, whatever else the data holds. */
const ONE_SERIES = new Set<Kind>(["pie", "doughnut", "funnel", "pyramid", "waterfall", "pareto", "map"]);
/** What a chart of this type leaves out, to say so. */
export const leftOut = (kind: Kind, { table: { series } }: Pick<Drawing, "table">): string => (series.length > 1 && ONE_SERIES.has(kind) ? `It shows ${series[0].name} only.` : "");

/** Why a chart can't take a type, or null when it can. */
export function misfit(kind: Kind, { table }: Drawing): string | null {
  if (kind === "map" && !mapFor(table)) return "A map needs the names of places, such as countries or US states.";
  if (kind === "gauge" && table.labels.length > 1) return `A gauge shows one number, and this data has ${table.labels.length} rows.`;
  if (kind === "combo" && table.series.length < 2) return "A column and line chart needs two measures, and this data has one.";
  if (kind === "sankey" && !table.targets && table.series.length < 2) return "A Sankey diagram needs to know where each value goes. Paste rows with a From and a To.";
  if (kind === "chord" && !table.targets && table.series.length < 2) return "A chord diagram needs to know where each value goes. Paste rows with a From and a To.";
  return null;
}

/** The drawing with the changes a message asks for, or null when the message asks for none. */
export function change(message: string, now: Drawing): { drawing: Drawing; said: string[] } | null {
  const text = message.trim();
  if (NEW.test(text)) return null;
  let drawing = { ...now };
  const said: string[] = [];
  const say = (sentence: string) => said.push(sentence);

  const title = /\b(?:title(?: it)?(?: to| as)?|call it|name it|rename (?:it|this)(?: to| as)?|change the title to|caption)\s*[:"“']*\s*(.+?)["”'.]*$/i.exec(text);
  if (title && !/^(?:off|size|color|colour)\b/i.test(title[1])) {
    drawing.title = title[1][0].toUpperCase() + title[1].slice(1, 90);
    return { drawing, said: ["I changed the title."] };
  }

  // The type, unless its name is part of something else, such as "a line at 500".
  const level = /\b(?:(?:target|goal|reference|limit|threshold|benchmark|average|mean)(?: line)?|line at)\b/i.test(text);
  const kind = level ? null : kindIn(text.replace(/\b(?:the|these|those) (?:bars?|columns?|lines?|areas?|pies?|rings?)\b/gi, " "));
  const flip = !level && /\b(?:flip|rotate|turn it (?:around|sideways)|swap the axes)\b/i.test(text);
  const wanted = kind ?? (flip ? (now.kind === "bar" ? "column" : "bar") : null);
  if (wanted && wanted !== drawing.kind) {
    const why = misfit(wanted, drawing);
    if (why) return { drawing: now, said: [why] };
    drawing = { ...drawing, kind: wanted, smooth: false, stacked: false };
    say([`It's ${aKind(wanted)} now.`, leftOut(wanted, now)].filter(Boolean).join(" "));
  }
  if (/\b(?:un-?stack|grouped|clustered|side by side|not stacked)\b/i.test(text)) {
    drawing.stacked = false;
    say("The series stand side by side.");
  } else if (/\bstack(?:ed)?\b/i.test(text)) {
    if (now.table.series.length < 2) return { drawing: now, said: ["Stacking needs more than one series, and this data has one."] };
    drawing.stacked = true;
    if (!["column", "bar", "area"].includes(drawing.kind)) drawing.kind = "column";
    say("The series are stacked.");
  }
  if (/\b(?:flat|2-?d|not 3-?d|no 3-?d)\b/i.test(text)) {
    drawing.solid = false;
    say("It's flat again.");
  } else if (/\b3-?d\b/i.test(text)) {
    if (!["column", "bar", "pie", "doughnut", "pareto", "funnel", "pyramid"].includes(drawing.kind)) return { drawing: now, said: [`I can't draw ${aKind(drawing.kind)} in 3D. Columns can be.`] };
    drawing.solid = true;
    say("It's in 3D now.");
  }
  if (/\b(?:smooth(?:er|ed)?|curved?|spline)\b/i.test(text) && ["line", "area"].includes(drawing.kind)) {
    drawing.smooth = true;
    say("The line is smooth.");
  } else if (/\b(?:straight|not smooth)\b/i.test(text) && drawing.smooth) {
    drawing.smooth = false;
    say("The line is straight.");
  }

  const top = /\b(?:only (?:the )?)?(?:top|first|biggest|largest|highest) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\b/i.exec(text);
  if (top && !new RegExp(`${top[0]} (?!only\\b|rows?\\b|bars?\\b|columns?\\b|slices?\\b|of (?:them|these)\\b|values?\\b|items?\\b)[a-z]`, "i").test(text)) {
    drawing.top = countOf(top[1]);
    drawing.order = "down";
    say(`Here are the top ${top[1].toLowerCase()}.`);
  } else if (/\b(?:show|bring back) (?:them |it )?all\b|\ball (?:rows|of them)\b/i.test(text)) {
    drawing.top = null;
    say("All the rows are back.");
  } else if (/\b(?:original|unsorted|un-?sort|don't sort)\b/i.test(text)) {
    drawing.order = null;
    say("The rows are in their first order.");
  } else if (/\b(?:alphabetical(?:ly)?|a to z|a-z|by name)\b/i.test(text)) {
    drawing.order = "name";
    say("The rows go from A to Z.");
  } else if (/\b(?:ascending|(?:smallest|lowest|least) (?:to|first))\b/i.test(text)) {
    drawing.order = "up";
    say("The smallest comes first.");
  } else if (/\b(?:sort(?:ed)?|order(?:ed)?|rank(?:ed)?|descending|(?:largest|biggest|highest|most) (?:to|first))\b/i.test(text)) {
    drawing.order = "down";
    say("The largest comes first.");
  }

  if (/\blight(?: ?mode| theme| background)?\b|\bwhite background\b/i.test(text)) {
    drawing.mode = "light";
    say("It uses the light theme.");
  } else if (/\bdark(?: ?mode| theme| background)?\b|\bblack background\b/i.test(text)) {
    drawing.mode = "dark";
    say("It uses the dark theme.");
  }
  const named = [...text.matchAll(COLOR)].map(([name]) => COLORS[name.toLowerCase()] ?? name.toLowerCase());
  if (/\b(?:colou?rful|default colou?rs?|original colou?rs?|reset the colou?rs?|more colou?rs?)\b/i.test(text)) {
    drawing.colors = null;
    say("It has its full palette.");
  } else if (named.length > 0) {
    drawing.colors = [...new Set(named)];
    say(named.length > 1 ? "It has its new colors." : "It has its new color.");
  }

  if (/\b(?:hide|remove|no|without|drop)\b.*\blegend\b/i.test(text)) {
    drawing.legend = false;
    say("The legend is gone.");
  } else if (/\blegend\b/i.test(text)) {
    drawing.legend = true;
    say("The legend is back.");
  }
  if (/\b(?:hide|remove|no|without|drop)\b.*\b(?:values?|numbers?|labels?|data labels)\b/i.test(text)) {
    drawing.values = false;
    say("The numbers are off the chart. Point at it to read them.");
  } else if (/\b(?:show|add|with|display|put|print)\b.*\b(?:values?|numbers?|labels?|data labels)\b/i.test(text)) {
    drawing.values = true;
    say("The numbers are on the chart.");
  }

  if (/\b(?:hide|remove|no|without|drop)\b.*\b(?:target|goal|reference|average|mean|line)\b/i.test(text) && now.line) {
    drawing.line = null;
    say("The line is gone.");
  } else if (level) {
    if (!HAS_AXES.has(drawing.kind)) return { drawing: now, said: [`There is no axis on ${aKind(drawing.kind)} to draw a line from. Ask for columns first.`] };
    const at = /(?:at|of|to|=|is)?\s*([$€£]?\d[\d,.]*\s?(?:%|[km]n?|bn?)?)\b/i.exec(text.replace(/^.*?\b(?:target|goal|reference|limit|threshold|benchmark|line)\b/i, ""));
    const value = at && readNumber(at[1].replace(/[.,]$/, ""))?.value;
    if (/\b(?:average|mean)\b/i.test(text)) {
      drawing.line = { value: "average", label: "Average" };
      say(`The line marks the average, ${shortNumber(average(now.table.series[0].values), now)}.`);
    } else if (value) {
      const name = /\b(target|goal|limit|threshold|benchmark)\b/i.exec(text)?.[1] ?? "Target";
      drawing.line = { value, label: name[0].toUpperCase() + name.slice(1).toLowerCase() };
      say(`The line marks ${shortNumber(value, now)}.`);
    } else return { drawing: now, said: ["At what value? For example, add a target line at 500."] };
  }

  const money = /\b(?:in|to|use|as) (euros?|dollars?|pounds?|yen|percent(?:ages?)?)\b/i.exec(text);
  if (money) {
    const unit = { e: { prefix: "€", suffix: "" }, d: { prefix: "$", suffix: "" }, y: { prefix: "¥", suffix: "" } }[money[1][0].toLowerCase()] ?? (/^pou/i.test(money[1]) ? { prefix: "£", suffix: "" } : { prefix: "", suffix: "%" });
    drawing.table = { ...now.table, series: now.table.series.map((s) => ({ ...s, unit })) };
    say("The unit is changed. The numbers are the same.");
  }

  if (said.length === 0) return null;
  // A new subject, such as "monthly costs as a line", is a new chart, not a change to this one.
  if (!THIS.test(text) && wanted && /\b(?:by|per|of|for|vs|versus|monthly|weekly|daily|quarterly|yearly)\b/i.test(text)) return null;
  return { drawing, said };
}

/** A number as people say it: "$1.2M", "48K" or "12.5%". */
export function shortNumber(value: number, { table }: Pick<Drawing, "table">): string {
  const { prefix, suffix } = table.series[0].unit;
  const size = Math.abs(value);
  const [by, mark] = size >= 1e9 ? [1e9, "B"] : size >= 1e6 ? [1e6, "M"] : size >= 1e4 ? [1e3, "K"] : [1, ""];
  return `${value < 0 ? "-" : ""}${prefix}${Number((size / by).toFixed(by === 1 ? 2 : 1)).toLocaleString("en-US")}${mark}${suffix}`;
}
