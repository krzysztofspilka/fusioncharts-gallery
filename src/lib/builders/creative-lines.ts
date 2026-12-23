import { chart, surface, table, type Builder } from "@/lib/builders/shared";
import { json, list } from "@/lib/builders/creative-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { LINE_AREA_CREATIVE } from "@/lib/real-data/line-area-creative";

/* Line & Area */

/** Each team in the nearest palette colour to its shirt: red for England and Wales, blue for France, green for Ireland. */
const KIT: Record<string, number> = { England: 5, France: 3, Ireland: 0, Italy: 4, Scotland: 1, Wales: 2 };

/** Final positions season by season, first place at the top; each tooltip gives the table points behind the position. */
export const bump: Builder = (ctx) => {
  const set = LINE_AREA_CREATIVE["bump-chart"];
  const seasons = [...set.data.categories];
  const teams = set.data.teams.map((t) => t.name);
  const positions = set.data.teams.map((t) => [...t.positions]);
  const points = set.data.teams.map((t) => [...t.points]);
  const colors = teams.map((team, t) => ctx.palette[KIT[team] ?? t]);
  const line = { lineThickness: "4", drawAnchors: "1", anchorRadius: "7", anchorAlpha: "100", anchorBgAlpha: "100", anchorBorderColor: surface(ctx.mode), anchorBorderThickness: "2" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // The axis runs from 0 to one more than the last position, so the top and bottom lines are not cut off; the limits stay unlabelled.
          yAxisMinValue: "0",
          yAxisMaxValue: String(teams.length + 1),
          adjustDiv: "0",
          numDivLines: String(teams.length),
          showLimits: "0",
          drawCrossLine: "0",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        categories: [{ category: seasons.map((label) => ({ label })) }],
        dataset: teams.map((team, t) => ({
          seriesname: team,
          color: colors[t],
          anchorBgColor: colors[t],
          ...line,
          data: positions[t].map((rank, r) => ({ value: String(rank), toolText: `<b>${team}</b>, ${seasons[r]}<br/>Position ${rank}, ${points[t][r]} points` })),
        })),
      },
      code: {
        before: [
          `const teams = ${list(teams)};`,
          `const seasons = ${list(seasons)};`,
          `const colors = ${list(colors)};`,
          `const line = ${json(line)};`,
          "const positions = [",
          ...positions.map((row) => `  ${list(row)},`),
          "];",
          "const points = [",
          ...points.map((row) => `  ${list(row)},`),
          "];",
        ].join("\n"),
        fields: {
          categories: "[{ category: seasons.map((label) => ({ label })) }]",
          dataset: [
            "teams.map((team, t) => ({",
            "    seriesname: team,",
            "    color: colors[t],",
            "    anchorBgColor: colors[t],",
            "    ...line,",
            "    data: positions[t].map((rank, r) => ({ value: String(rank), toolText: `<b>${team}</b>, ${seasons[r]}<br/>Position ${rank}, ${points[t][r]} points` })),",
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}, with table points in brackets.`,
      ["Team", ...seasons],
      teams.map((team, t) => [team, ...positions[t].map((rank, r) => `${rank} (${points[t][r]})`)]),
    ),
    ...cited(set),
  };
};

/**
 * Two values per item joined by a line, coloured by the direction of the change: up, down or level. The labels are
 * annotations beside the end points, the first value to the left and the second, with the name, to the right, so close
 * values stack as a column of labels rather than overlapping above their points.
 */
export const slope: Builder = (ctx) => {
  const set = LINE_AREA_CREATIVE["slope-chart"];
  const [from, to] = set.data.categories;
  const fmt = unitText(set.copy);
  const names = set.data.series.map((s) => s.name);
  const last = set.data.series.map((s) => s.values[0] ?? 0);
  const current = set.data.series.map((s) => s.values[1] ?? 0);
  const colors = names.map((_, i) => (current[i] > last[i] ? ctx.tone.gain : current[i] < last[i] ? ctx.tone.loss : ctx.ink.subtext));
  const startLabels = last.map((v) => fmt(v));
  const endLabels = current.map((v, i) => `${fmt(v)} ${names[i]}`);
  const all = [...last, ...current];
  const ends = { drawAnchors: "1", anchorRadius: "5", anchorAlpha: "100", anchorBgAlpha: "100", lineThickness: "3" };
  const label = { type: "text", fontSize: "12", color: ctx.ink.text };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "0",
          showLegend: "0",
          showYAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          // One unit of room above and below, so the axis gives every point all the height it can.
          yAxisMinValue: String(Math.floor(Math.min(...all)) - 1),
          yAxisMaxValue: String(Math.ceil(Math.max(...all)) + 1),
          drawCrossLine: "0",
          // Room beside the end points for their labels.
          canvasLeftPadding: "64",
          canvasRightPadding: "120",
          plotToolText: "<b>$seriesName</b>, $label<br/>$dataValue",
        }),
        categories: [{ category: [{ label: from }, { label: to }] }],
        dataset: names.map((name, i) => ({
          seriesname: name,
          color: colors[i],
          anchorBgColor: colors[i],
          ...ends,
          data: [{ value: String(last[i]) }, { value: String(current[i]) }],
        })),
        annotations: {
          groups: [
            {
              id: "labels",
              items: names.flatMap((_, i) => [
                { ...label, text: startLabels[i], x: `$dataset.${i}.set.0.x - 10`, y: `$dataset.${i}.set.0.y`, align: "right" },
                { ...label, text: endLabels[i], x: `$dataset.${i}.set.1.x + 10`, y: `$dataset.${i}.set.1.y`, align: "left" },
              ]),
            },
          ],
        },
      },
      code: {
        before: [
          `const names = ${list(names)};`,
          `const last = ${list(last)};`,
          `const current = ${list(current)};`,
          `const colors = ${list(colors)};`,
          `const startLabels = ${list(startLabels)};`,
          `const endLabels = ${list(endLabels)};`,
          `const ends = ${json(ends)};`,
          `const label = ${json(label)};`,
        ].join("\n"),
        fields: {
          categories: `[{ category: [{ label: ${json(from)} }, { label: ${json(to)} }] }]`,
          dataset: [
            "names.map((name, i) => ({",
            "    seriesname: name,",
            "    color: colors[i],",
            "    anchorBgColor: colors[i],",
            "    ...ends,",
            "    data: [{ value: String(last[i]) }, { value: String(current[i]) }],",
            "  }))",
          ].join("\n"),
          annotations: [
            "{",
            "    groups: [",
            "      {",
            '        id: "labels",',
            "        items: names.flatMap((_, i) => [",
            "          { ...label, text: startLabels[i], x: `$dataset.${i}.set.0.x - 10`, y: `$dataset.${i}.set.0.y`, align: \"right\" },",
            "          { ...label, text: endLabels[i], x: `$dataset.${i}.set.1.x + 10`, y: `$dataset.${i}.set.1.y`, align: \"left\" },",
            "        ]),",
            "      },",
            "    ],",
            "  }",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      ["Team", from, to, "Change"],
      names.map((name, i) => [name, fmt(last[i]), fmt(current[i]), current[i] === last[i] ? "No change" : `${current[i] > last[i] ? "+" : "-"}${fmt(Math.abs(current[i] - last[i]))}`]),
    ),
    ...cited(set),
  };
};

/** The periodic-table blocks in the colours tables often give them: d in blue, p in gold, s in pink, f in green. */
const BLOCK_HUES = [3, 7, 5, 0];

/** Stacked bands around a middle line: an invisible first band holds half the empty space in each decade. */
export const stream: Builder = (ctx) => {
  const set = LINE_AREA_CREATIVE.streamgraph;
  const decades = [...set.data.categories];
  const series = set.data.series.map((s) => ({ name: s.name, data: s.values.map((v) => v ?? 0) }));
  const totals = decades.map((_, i) => series.reduce((sum, s) => sum + s.data[i], 0));
  const peak = Math.max(...totals);
  const base = totals.map((total) => (peak - total) / 2);
  const colors = series.map((_, i) => ctx.palette[BLOCK_HUES[i] ?? i]);
  const helper = { seriesname: "Middle", includeInLegend: "0", alpha: "0", showValues: "0" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showYAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          showSum: "0",
          drawCrossLine: "0",
          drawAnchors: "1",
          anchorAlpha: "0",
          anchorRadius: "5",
          plotFillAlpha: "92",
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "1",
          labelStep: "2",
        }),
        categories: [{ category: decades.map((label) => ({ label })) }],
        dataset: [
          { ...helper, data: base.map((value, i) => ({ value: String(value), toolText: `<b>${decades[i]}</b><br/>${totals[i]} elements in all` })) },
          ...series.map((s, i) => ({
            seriesname: s.name,
            color: colors[i],
            data: s.data.map((value, j) => ({ value: String(value), toolText: `<b>${s.name}</b>, ${decades[j]}<br/>${value} ${value === 1 ? "element" : "elements"}` })),
          })),
        ],
      },
      code: {
        before: [
          "const decades = [",
          ...Array.from({ length: Math.ceil(decades.length / 10) }, (_, k) => `  ${decades.slice(k * 10, k * 10 + 10).map((d) => json(d)).join(", ")},`),
          "];",
          "const series = [",
          ...series.map((s) => `  { name: ${json(s.name)}, data: ${list(s.data)} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const helper = ${json(helper)};`,
          "const totals = decades.map((_, i) => series.reduce((sum, s) => sum + s.data[i], 0));",
          "const peak = Math.max(...totals);",
          "const base = totals.map((total) => (peak - total) / 2);",
        ].join("\n"),
        fields: {
          categories: "[{ category: decades.map((label) => ({ label })) }]",
          dataset: [
            "[",
            "    { ...helper, data: base.map((value, i) => ({ value: String(value), toolText: `<b>${decades[i]}</b><br/>${totals[i]} elements in all` })) },",
            "    ...series.map((s, i) => ({",
            "      seriesname: s.name,",
            "      color: colors[i],",
            '      data: s.data.map((value, j) => ({ value: String(value), toolText: `<b>${s.name}</b>, ${decades[j]}<br/>${value} ${value === 1 ? "element" : "elements"}` })),',
            "    })),",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Decade", ...series.map((s) => s.name), "In all"],
      decades.map((d, i) => [d, ...series.map((s) => String(s.data[i])), String(totals[i])]),
    ),
    ...cited(set),
  };
};
