import { describe, expect, it } from "vitest";
import { ANSWERS } from "@/lib/ask/answers";
import { draw } from "@/lib/ask/draw";
import { withFile } from "@/lib/ask/file";
import { KNOWN } from "@/lib/ask/known";
import { placesOf } from "@/lib/ask/places";
import { reply, STARTERS } from "@/lib/ask/reply";
import type { Chart, Drawing, ExampleEntry, Reply } from "@/lib/ask/types";
import { CHARTS, chartHref } from "@/lib/catalog";
import { BUILDER } from "@/lib/website/builder";
import { AI } from "@/lib/website/ai";

const examples: ExampleEntry[] = CHARTS.map((chart) => [chart.slug, chart.title, chart.blurb, chartHref(chart)]);
const ask = (message: string, chart: Chart | null = null, before: Chart | null = null) => reply(message, { chart, before, examples });
/** What a run of messages leaves on screen. */
const after = (...messages: string[]): Reply & { chart: Drawing } => {
  let chart: Chart | null = null;
  let last: Reply = { text: "", next: [] };
  for (const message of messages) {
    last = ask(message, chart);
    chart = last.chart ?? chart;
  }
  return { ...last, chart: chart as Drawing };
};
const typeOf = (chart: Chart | undefined) => (chart?.from === "table" ? draw(chart).type : chart?.slug);

describe("a request without data", () => {
  it.each([
    ["Compare sales by region", "column2d", "Sales by region"],
    ["Show each market's share", "doughnut2d", "Share by market"],
    ["Create a chart of sales by region", "column2d", "Sales by region"],
    ["monthly revenue", "line", "Monthly revenue"],
    ["Revenue as columns and margin as a line by month", "mscombidy2d", "Monthly revenue and margin"],
    ["stacked bar of costs and profit by quarter", "stackedbar2d", "Quarterly costs and profit"],
    ["a funnel of signups", "funnel", "Signups"],
    ["pie chart of traffic by channel", "pie2d", "Traffic by channel"],
  ])("draws %s", (message, type, title) => {
    const { chart, text } = ask(message);
    expect(typeOf(chart)).toBe(type);
    expect(chart!.title).toBe(title);
    expect((chart as Drawing).sample).toBe(true);
    expect(text).toContain("The numbers are samples");
  });

  it("puts customers on a map", () => {
    const { chart } = ask("Put our customers on a map");
    const { packs, map } = draw(chart as Drawing);
    expect(packs).toEqual(["maps"]);
    expect(map).toMatch(/^world/);
  });

  it("shows our own example for a type with data all its own, or for a subject one of them covers", () => {
    expect(typeOf(ask("Plot the share price").chart)).toBe("candlestick");
    expect(typeOf(ask("make me a gantt chart").chart)).toBe("gantt");
    expect(typeOf(ask("the energy from source to use").chart)).toBe("advanced-sankey-diagram");
  });

  it.each([
    ["top 5 products by revenue", "Revenue by product", 5],
    ["server uptime this week", "Daily server uptime", 7],
  ])("reads what to list in %s", (message, title, count) => {
    const { chart } = ask(message) as { chart: Drawing };
    expect(chart.title).toBe(title);
    expect(chart.table.labels).toHaveLength(count);
  });

  it("keeps names as they are written, in one unit", () => {
    const { chart } = ask("compare iPhone and Android market share") as { chart: Drawing };
    expect(chart.title).toBe("iPhone and Android market share by region");
    expect(new Set(chart.table.series.map((s) => s.unit.suffix))).toEqual(new Set(["%"]));
  });

  it("asks what to split by when that is missing, and says so when there is no chart in the words", () => {
    const { text, next, chart } = ask("penguins");
    expect(text).toBe("What should I split penguins by?");
    expect(next[0]).toBe("Penguins by month");
    expect(chart).toBeUndefined();
    expect(ask("").chart).toBeUndefined();
  });

  it("answers every request the site itself suggests with a chart", () => {
    for (const message of [...STARTERS, ...AI.hero.rows!.map((row) => row.title)]) expect(ask(message).chart, message).toBeDefined();
  });
});

describe("a reader's own data", () => {
  it("reads a sheet, its header and its units", () => {
    const { chart, text } = ask("Country\tRevenue\nGermany\t$1,200\nFrance\t$950\nSpain\t$430") as { chart: Drawing; text: string };
    expect(chart.sample).toBe(false);
    expect(chart.table).toMatchObject({ dimension: "Country", labels: ["Germany", "France", "Spain"], series: [{ name: "Revenue", unit: { prefix: "$", suffix: "" }, values: [1200, 950, 430] }] });
    expect(chart.title).toBe("Revenue by country");
    expect(text).toContain("The highest value is $1,200, for Germany.");
    expect(ask("put it on a map", chart).chart).toMatchObject({ kind: "map" });
  });

  it("reads pairs written in a sentence", () => {
    const { chart } = ask("pie chart of apples 30, pears 20, plums 10") as { chart: Drawing };
    expect(chart.kind).toBe("pie");
    expect(chart.table.series[0].values).toEqual([30, 20, 10]);
  });

  it("reads shares written before their names", () => {
    const { chart } = ask("a pie chart of 40% cats, 35% dogs, 25% birds") as { chart: Drawing };
    expect(chart.table).toMatchObject({ labels: ["cats", "dogs", "birds"], series: [{ values: [40, 35, 25], unit: { suffix: "%" } }] });
  });

  it("draws time as a line and says how it changed", () => {
    const { chart, text } = ask("Month,Visits\nJan,100\nFeb,140\nMar,150") as { chart: Drawing; text: string };
    expect(chart.kind).toBe("line");
    expect(text).toContain("It grew 50% from Jan to Mar.");
  });

  it("keeps the chart's type when new data follows", () => {
    expect(after("Region,Sales\nNorth,4\nSouth,9\nWest,5", "make it a doughnut", "Region,Sales\nNorth,6\nSouth,7\nWest,8").chart.kind).toBe("doughnut");
  });

  it("says so when the rows hold no numbers", () => {
    expect(ask("name,city\nAnn,Oslo\nBo,Rome").chart).toBeUndefined();
  });
});

describe("a change to the chart", () => {
  const data = "Region,Sales\nNorth,4\nSouth,9\nWest,5";
  it.each([
    ["make it horizontal", { kind: "bar" }],
    ["sort it", { order: "down" }],
    ["show the top 2", { top: 2, order: "down" }],
    ["make it 3D", { solid: true }],
    ["use green", { colors: ["#3dd68c"] }],
    ["switch to dark", { mode: "dark" }],
    ["hide the values", { values: false }],
    ["call it Our best year", { title: "Our best year" }],
    ["add an average line", { line: { value: "average", label: "Average" } }],
    ["add a target line at 8", { line: { value: 8, label: "Target" } }],
  ])("%s", (message, expected) => {
    const { chart, text } = after(data, message);
    expect(chart).toMatchObject(expected);
    expect(text).not.toBe("");
  });

  it("explains what it can't do instead of drawing it wrong", () => {
    expect(after(data, "stack it")).toMatchObject({ text: expect.stringContaining("one series"), chart: { stacked: false } });
    expect(after(data, "put it on a map").text).toContain("names of places");
  });

  it("goes back one step", () => {
    const first = ask(data).chart!;
    expect(ask("undo", ask("make it a pie", first).chart, first).chart).toBe(first);
  });

  it("starts over for a new request", () => {
    expect(after(data, "Create a line chart of visits by month").chart).toMatchObject({ kind: "line", title: "Monthly visits", sample: true });
  });
});

describe("questions", () => {
  it.each([
    ["How do I export this as a PNG?", "/docs/export"],
    ["Can I use it with React?", "/integrations"],
    ["How much does it cost?", "/pricing"],
    ["Is my data private?", "/security"],
  ])("%s", (message, href) => {
    const { link, chart } = ask(message);
    expect(chart).toBeUndefined();
    expect(link!.href).toContain(href);
  });

  it("names the chart that suits the job, and shows it", () => {
    expect(ask("Which chart is best for trends over time?").chart).toMatchObject({ kind: "line" });
    expect(ask("What chart should I use for parts of a whole?").chart).toMatchObject({ kind: "doughnut" });
  });

  it("links to pages that exist", () => {
    const pages = new Set(CHARTS.map(chartHref));
    for (const { link } of ANSWERS) if (link && /\/(?:charts|stock)\/./.test(link.href)) expect(pages).toContain(link.href);
  });
});

describe("the chart's configuration", () => {
  it("never holds a setting without a value", () => {
    for (const kind of ["column", "bar", "line", "area", "combo", "pie", "doughnut", "funnel", "pyramid", "radar", "waterfall", "pareto", "heatmap", "scatter", "sankey", "chord", "gauge", "map"] as const) {
      const { chart } = ask("Country,Sales,Costs\nFrance,4,2\nSpain,9,3\nItaly,5,4") as { chart: Drawing };
      const { dataSource } = draw({ ...chart, kind });
      expect(JSON.stringify(dataSource, (_, value) => (value === undefined ? "MISSING" : value)), kind).not.toMatch(/MISSING|NaN|Infinity/);
    }
  });
});

describe("questions with published figures", () => {
  it("are answered with those figures and who published them", () => {
    for (const { title, table, text, sources, next } of KNOWN) {
      for (const { name, values } of table.series) expect(values, `${title}: ${name}`).toHaveLength(table.labels.length);
      expect(sources.length, title).toBeGreaterThan(0);
      expect(text, title).not.toMatch(/sample/);
      for (const message of next) expect(ask(message, ask(title).chart ?? null).chart, message).toBeDefined();
    }
    for (const message of [BUILDER.example, ...BUILDER.tries]) expect((ask(message).chart as Drawing).sources, message).toBeDefined();
  });

  it("tell AI spending over time from where it goes and what it runs on", () => {
    expect(ask("AI spending by 2030").chart).toMatchObject({ kind: "column", title: "Worldwide spending on AI", sources: [{ label: "Gartner, October 2026" }] });
    expect(ask("AI spending by 2035").text).toContain("ends in 2030");
    expect(ask("Where does the AI money go?").chart).toMatchObject({ kind: "bar", title: "Worldwide AI spending by market" });
    const { dataSource, type } = draw(ask(BUILDER.example).chart as Drawing);
    expect(type).toBe("mscombidy2d");
    expect(dataSource.chart).toMatchObject({ numberSuffix: "T", sNumberSuffix: " TWh", subcaption: "Sources: Gartner, October 2026 and IEA, April 2026" });
  });

  it("know every place on their maps", () => {
    for (const { title, table } of KNOWN.filter(({ table: { dimension } }) => dimension === "Country")) expect(placesOf(table.labels)?.ids, title).not.toContain(null);
  });

  it("are about the reader's own numbers when they say so", () => {
    for (const message of ["Our AI spending by team", "AI spending by department"]) expect(ask(message).chart, message).not.toHaveProperty("sources");
  });
});

describe("a file added to the prompt", () => {
  const file = (text: string) => new File([text], "sales.csv");

  it("goes under the words, and is charted", async () => {
    const added = await withFile("Show this as bars", file("Quarter,Sales\nQ1,120\nQ2,150\n"));
    expect(added).toEqual({ text: "Show this as bars\nQuarter,Sales\nQ1,120\nQ2,150" });
    expect(ask("text" in added ? added.text : "").chart).toMatchObject({ kind: "bar", table: { labels: ["Q1", "Q2"] } });
  });

  it("is refused when it has no text, or too much", async () => {
    expect(await withFile("", file("PK\u0000\u0000"))).toHaveProperty("problem");
    expect(await withFile("", file("1,2\n".repeat(30_000)))).toHaveProperty("problem");
  });
});
