import { list } from "@/lib/builders/creative-shared";
import { chart, mix, surface, table, type Attrs, type Builder, type BuildContext } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { RELATIONSHIP_HEATMAPS } from "@/lib/real-data/relationship-heatmaps";

/*
 * Advanced Heat Map: FusionCharts' own heatmap with solar power's share of electricity in 25 countries, year by year.
 * Colour follows the logarithm of each share, so the stops 0.01%, 0.1%, 1% and 10% sit at nearly even steps. The key
 * is drawn with annotations above the grid, because the built-in gradient legend would print the logarithms. A dashed
 * vertical trend line marks each dated event.
 */

/** A share's place on the colour scale. Adding 1 before the logarithm keeps a share of 0 on the scale. */
const level = (share: number) => Math.log10(1 + share * 100).toFixed(3);
const label = (n: number) => n.toLocaleString("en-US");

const DATA_CODE = [
  "const years = Array.from({ length: yearCount }, (_, i) => first + i);",
  "const level = (share = 0) => Math.log10(1 + share * 100).toFixed(3);",
  "",
  "const data = countries.flatMap((country, r) =>",
  "  country.values.map((value, c) => ({",
  "    rowid: `r${r}`, columnid: String(years[c]), value: level(value), tooltext: `<b>${country.name}</b><br>${years[c]}: ${value}% of electricity`,",
  "  })),",
  ");",
  "",
  "const text = (id = \"\", value = \"\", x = \"\", y = \"\", align = \"center\", bold = \"0\") => ({",
  '  id, type: "text", text: value, x, y, align, valign: "middle", bold, fontsize: "11", color: label,',
  "});",
  "const key = [",
  '  text("keyTitle", "Solar share, %", "$canvasStartX - 10", "$canvasStartY - 26", "right", "1"),',
  "  ...stops.slice(1).flatMap((stop, i) => [",
  "    {",
  '      id: `band${i}`, type: "rectangle", x: `$canvasStartX + ${i * 36}`, y: "$canvasStartY - 32",',
  '      tox: `$canvasStartX + ${36 + i * 36}`, toy: "$canvasStartY - 21", fillcolor: `${colors[i]},${colors[i + 1]}`, fillangle: "0",',
  "    },",
  '    text(`tick${i + 1}`, stop.toLocaleString("en-US"), `$canvasStartX + ${36 + i * 36}`, "$canvasStartY - 11"),',
  "  ]),",
  '  text("tick0", "0", "$canvasStartX", "$canvasStartY - 11"),',
  "];",
  "",
  "const event = (year = 0, name = \"\", at = \"start\") => ({",
  '  startvalue: String(year - first + (at === "end" ? 0.5 : -0.5)), color: ink, thickness: "2", dashed: "1", dashlen: "5", dashgap: "3", displayvalue: name,',
  "});",
].join("\n");

/** Colour stops on the log scale, pale to strong, in several theme hues, ending in the warm colours of sunshine. */
function stopColors(ctx: BuildContext): string[] {
  const p = ctx.palette;
  const base = surface(ctx.mode);
  const dark = ctx.mode === "dark";
  return [mix(base, p[4], dark ? 0.16 : 0.08), mix(base, p[4], dark ? 0.42 : 0.36), p[4], p[3], p[1], p[6], p[5], p[2], p[7]];
}

export const advancedHeatMap: Builder = (ctx) => {
  const set = RELATIONSHIP_HEATMAPS["advanced-heat-map"];
  const { years, rows: countries, events, stops } = set.data;
  const first = years[0];
  const pct = unitText(set.copy);
  const colors = stopColors(ctx);
  const ink = ctx.ink.text;
  const muted = ctx.ink.label;

  const data: Attrs[] = countries.flatMap((country, r) =>
    country.values.map((value, c) => ({
      rowid: `r${r}`,
      columnid: String(years[c]),
      value: level(value),
      tooltext: `<b>${country.name}</b><br>${years[c]}: ${value}% of electricity`,
    })),
  );

  const text = (id: string, value: string, x: string, y: string, align = "center", bold = "0"): Attrs => ({
    id,
    type: "text",
    text: value,
    x,
    y,
    align,
    valign: "middle",
    bold,
    fontsize: "11",
    color: muted,
  });
  const key: Attrs[] = [
    text("keyTitle", "Solar share, %", "$canvasStartX - 10", "$canvasStartY - 26", "right", "1"),
    ...stops.slice(1).flatMap((stop, i) => [
      {
        id: `band${i}`,
        type: "rectangle",
        x: `$canvasStartX + ${i * 36}`,
        y: "$canvasStartY - 32",
        tox: `$canvasStartX + ${36 + i * 36}`,
        toy: "$canvasStartY - 21",
        fillcolor: `${colors[i]},${colors[i + 1]}`,
        fillangle: "0",
      },
      text(`tick${i + 1}`, label(stop), `$canvasStartX + ${36 + i * 36}`, "$canvasStartY - 11"),
    ]),
    text("tick0", "0", "$canvasStartX", "$canvasStartY - 11"),
  ];
  // An event late in its year is drawn at the year's end, the others at its start.
  const event = (year: number, name: string, at: string): Attrs => ({
    startvalue: String(year - first + (at === "end" ? 0.5 : -0.5)),
    color: ink,
    thickness: "2",
    dashed: "1",
    dashlen: "5",
    dashgap: "3",
    displayvalue: name,
  });

  // The summary: each country's share at three points in time, and the first year solar gave it 1% of its power.
  const marks = [2010, 2020, years[years.length - 1]];
  const passed = (values: number[]) => {
    const at = values.findIndex((v) => v >= 1);
    if (at === 0) return `${first} or earlier`;
    return at < 0 ? "Not yet" : String(years[at]);
  };
  const latest = countries.map((country) => country.values[country.values.length - 1]);
  const leader = latest.indexOf(Math.max(...latest));
  const opening = countries.map((country) => country.values[0]);
  const early = opening.indexOf(Math.max(...opening));
  const over = latest.filter((v) => v >= 1).length;
  const eventsCode = `[\n${events.map((e) => `  { year: ${e.year}, label: ${JSON.stringify(e.label)}, at: ${JSON.stringify(e.at)} },`).join("\n")}\n]`;

  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // Room between the source line and the grid for the colour key.
          captionPadding: "46",
          showLegend: "0",
          labelStep: "5",
          labelFontSize: "10",
          showPlotBorder: "1",
          plotBorderThickness: "1",
          plotBorderAlpha: "100",
          plotBorderColor: surface(ctx.mode),
          mapByPercent: "0",
          showTrendlinesOnTop: "1",
          trendValueFontSize: "11",
          trendValueFontBold: "1",
          trendValueFontColor: ink,
          chartRightMargin: "12",
          // Years print under the grid, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
        }),
        rows: { row: countries.map((country, r) => ({ id: `r${r}`, label: country.name })) },
        columns: { column: years.map((year) => ({ id: String(year), label: String(year) })) },
        dataset: [{ data }],
        colorRange: { gradient: "1", minValue: "0", code: colors[0], color: stops.slice(1).map((stop, i) => ({ code: colors[i + 1], maxValue: level(stop) })) },
        vtrendlines: [{ line: events.map((e) => event(e.year, e.label, e.at)) }],
        annotations: { groups: [{ id: "key", items: key }] },
      },
      code: {
        before: [
          "const countries = [",
          ...countries.map((country) => `  { name: ${JSON.stringify(country.name)}, values: ${list(country.values)} },`),
          "];",
          `const first = ${first};`,
          `const yearCount = ${years.length};`,
          `const events = ${eventsCode};`,
          `const stops = ${list(stops)};`,
          `const colors = ${list(colors)};`,
          `const ink = "${ink}";`,
          `const label = "${muted}";`,
          "",
          DATA_CODE,
        ].join("\n"),
        fields: {
          rows: "{ row: countries.map((country, r) => ({ id: `r${r}`, label: country.name })) }",
          columns: "{ column: years.map((year) => ({ id: String(year), label: String(year) })) }",
          dataset: "[{ data }]",
          colorRange: '{ gradient: "1", minValue: "0", code: colors[0], color: stops.slice(1).map((stop, i) => ({ code: colors[i + 1], maxValue: level(stop) })) }',
          vtrendlines: "[{ line: events.map((e) => event(e.year, e.label, e.at)) }]",
          annotations: '{ groups: [{ id: "key", items: key }] }',
        },
      },
      alt: `Heat map of solar power's share of electricity in ${countries.length} countries from ${first} to ${years[years.length - 1]}, on a log color scale. In ${first} the highest share is ${pct(opening[early])}, in ${countries[early].name}. By ${years[years.length - 1]}, ${over} of the ${countries.length} countries get 1% or more, and ${countries[leader].name} leads with ${pct(latest[leader])}. ${events.length === 1 ? "A dashed line marks" : "Dashed lines mark"} the ${events.map((e) => `${e.label.split(" ").slice(0, 2).join(" ")} in ${e.year}`).join(" and the ")}.`,
    },
    table: table(
      `${set.copy.caption}: each country's share in three years, and the first year solar gave it 1% of its electricity.`,
      ["Country", ...marks.map(String), "First year at 1%"],
      countries.map((country) => [country.name, ...marks.map((year) => pct(country.values[years.indexOf(year)])), passed(country.values)]),
    ),
    ...cited(set),
  };
};

export const variants: Record<string, Builder> = {
  "advanced-heat-map": advancedHeatMap,
};
