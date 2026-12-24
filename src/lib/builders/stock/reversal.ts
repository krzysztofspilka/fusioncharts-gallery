import { chart, str, surface, table, type Builder } from "@/lib/builders/shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { WEEKS, type Bar } from "@/lib/builders/stock-data";
import { dayText, ratesFrom, realSet } from "@/lib/builders/stock/shared";

/* Price charts that leave time out and move only when the price reverses. */

/** The size of a renko brick, and of a point and figure box: one yen. */
const BRICK = 1;

/**
 * Renko bricks on the daily rates shown: a new brick only once the rate has moved a whole brick past the last one.
 * Each brick keeps the day it formed, so the tooltip can show it and the first brick of each month can be labelled.
 */
function renko(days: [string, number][]) {
  let lo = Math.floor(days[0][1] / BRICK) * BRICK;
  let hi = lo;
  return days.flatMap(([date, c]) => {
    const up = Math.floor((c - hi) / BRICK);
    const down = Math.floor((lo - c) / BRICK);
    if (up > 0) {
      const made = Array.from({ length: up }, (_, j) => ({ from: hi + BRICK * j, to: hi + BRICK * j + BRICK, date }));
      lo = hi + BRICK * up - BRICK;
      hi += BRICK * up;
      return made;
    }
    if (down > 0) {
      const made = Array.from({ length: down }, (_, j) => ({ from: lo - BRICK * j, to: lo - BRICK * j - BRICK, date }));
      hi = lo - BRICK * down + BRICK;
      lo -= BRICK * down;
      return made;
    }
    return [];
  });
}

/** "Jan 25" for a date in January 2025. */
const monthOf = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

export const renkoChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = ratesFrom("JPY", set.data.first);
  const bricks = renko(shown);
  const bottom = Math.min(...bricks.map((b) => Math.min(b.from, b.to)));
  const labels = bricks.map((b, i) => (i === 0 || monthOf(b.date) !== monthOf(bricks[i - 1].date) ? monthOf(b.date) : ""));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "0",
          plotSpacePercent: "0",
          showSum: "0",
          showLegend: "0",
          xAxisName: "Bricks, labelled with the month of the first brick in it",
          yAxisMinValue: str(bottom - BRICK),
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "1",
        }),
        categories: [{ category: labels.map((label) => ({ label })) }],
        dataset: [
          { seriesname: "Base", includeInLegend: "0", data: bricks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },
          { seriesname: "Brick", data: bricks.map((b) => ({ value: String(BRICK), color: b.to > b.from ? ctx.tone.gain : ctx.tone.loss, tooltext: `¥${b.from} to ¥${b.to}<br/>Formed on ${dayText(b.date)} ${b.date.slice(0, 4)}` })) },
        ],
      },
      code: {
        before: [
          `const days = ${JSON.stringify(shown)};`,
          `const brick = ${BRICK};`,
          "let lo = Math.floor(Number(days[0][1]) / brick) * brick;",
          "let hi = lo;",
          "const bricks = days.flatMap((day) => {",
          "  const date = String(day[0]);",
          "  const c = Number(day[1]);",
          "  const up = Math.floor((c - hi) / brick);",
          "  const down = Math.floor((lo - c) / brick);",
          "  if (up > 0) {",
          "    const made = Array.from({ length: up }, (_, j) => ({ from: hi + brick * j, to: hi + brick * j + brick, date }));",
          "    lo = hi + brick * up - brick;",
          "    hi += brick * up;",
          "    return made;",
          "  }",
          "  if (down > 0) {",
          "    const made = Array.from({ length: down }, (_, j) => ({ from: lo - brick * j, to: lo - brick * j - brick, date }));",
          "    hi = lo - brick * down + brick;",
          "    lo -= brick * down;",
          "    return made;",
          "  }",
          "  return [];",
          "});",
          'const months = bricks.map((b) => new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }));',
          'const formed = bricks.map((b) => `${new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })} ${b.date.slice(0, 4)}`);',
        ].join("\n"),
        fields: {
          categories: '[{ category: months.map((m, i) => ({ label: i === 0 || m !== months[i - 1] ? m : "" })) }]',
          dataset: [
            "[",
            '    { seriesname: "Base", includeInLegend: "0", data: bricks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },',
            `    { seriesname: "Brick", data: bricks.map((b, i) => ({ value: String(brick), color: b.to > b.from ? "${ctx.tone.gain}" : "${ctx.tone.loss}", tooltext: \`¥\${b.from} to ¥\${b.to}<br/>Formed on \${formed[i]}\` })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Bricks of ¥${BRICK} in the order they formed, from ${shown.length} daily rates, with the day each one formed.`,
      ["Brick", "From", "To", "Direction", "Formed on"],
      bricks.map((b, i) => [String(i + 1), `¥${b.from}`, `¥${b.to}`, b.to > b.from ? "Up" : "Down", b.date]),
    ),
    ...cited(set),
  };
};

/** Point and figure, ¥1 boxes and a 3-box reversal, from each day's high and low: for daily rates, the rate itself. */
function pointAndFigure(rows: Bar[]) {
  const [first, ...rest] = rows;
  const columns = [{ rising: true, from: Math.floor(Number(first[3])), to: Math.floor(Number(first[2])) }];
  rest.forEach((row) => {
    const high = Number(row[2]);
    const low = Number(row[3]);
    const col = columns[columns.length - 1];
    if (col.rising) {
      if (Math.floor(high) > col.to) col.to = Math.floor(high);
      else if (low <= col.to - 3) columns.push({ rising: false, from: col.to - 1, to: Math.ceil(low) });
    } else if (Math.ceil(low) < col.to) col.to = Math.ceil(low);
    else if (high >= col.to + 3) columns.push({ rising: true, from: col.to + 1, to: Math.floor(high) });
  });
  return columns;
}

const PNF_CODE = [
  "const [first, ...rest] = rates;",
  "const columns = [{ rising: true, from: Math.floor(first), to: Math.floor(first) }];",
  "rest.forEach((rate) => {",
  "  const [high, low] = [rate, rate];",
  "  const col = columns[columns.length - 1];",
  "  if (col.rising) {",
  "    if (Math.floor(high) > col.to) col.to = Math.floor(high);",
  "    else if (low <= col.to - 3) columns.push({ rising: false, from: col.to - 1, to: Math.ceil(low) });",
  "  } else if (Math.ceil(low) < col.to) col.to = Math.ceil(low);",
  "  else if (high >= col.to + 3) columns.push({ rising: true, from: col.to + 1, to: Math.floor(high) });",
  "});",
  "const [xs, os] = [true, false].map((rising) =>",
  "  columns.flatMap((col, i) =>",
  "    col.rising === rising ? Array.from({ length: Math.abs(col.to - col.from) + 1 }, (_, j) => ({ x: i + 1, y: Math.min(col.from, col.to) + j })) : [],",
  "  ),",
  ");",
  "const signals = columns.flatMap((col, i) => {",
  "  if (i < 2) return [];",
  "  const before = columns[i - 2].to;",
  "  if (col.rising && col.to > before) return [{ x: i + 1, y: before + 1, rising: true }];",
  "  if (!col.rising && col.to < before) return [{ x: i + 1, y: before - 1, rising: false }];",
  "  return [];",
  "});",
].join("\n");

/**
 * The classic signals: a column of X that rises above the last column of X (a double top), or a column of O that falls
 * below the last column of O (a double bottom). Each is the first box beyond the earlier column.
 */
const pnfSignals = (columns: { rising: boolean; to: number }[]) =>
  columns.flatMap((col, i) => {
    if (i < 2) return [];
    const before = columns[i - 2].to;
    if (col.rising && col.to > before) return [{ x: i + 1, y: before + 1, rising: true }];
    if (!col.rising && col.to < before) return [{ x: i + 1, y: before - 1, rising: false }];
    return [];
  });
const signalText = (s: { x: number; y: number; rising: boolean }) =>
  s.rising ? `Double top: column ${s.x} rises above the last X column at ¥${s.y}` : `Double bottom: column ${s.x} falls below the last O column at ¥${s.y}`;

export const pnf: Builder = (ctx) => {
  const set = realSet(ctx);
  const rates = ratesFrom("JPY", set.data.first);
  const columns = pointAndFigure(rates.map(([date, rate]): Bar => [date, rate, rate, rate, rate]));
  const boxesOf = (rising: boolean) =>
    columns.flatMap((col, i) =>
      col.rising === rising ? Array.from({ length: Math.abs(col.to - col.from) + 1 }, (_, j) => ({ x: i + 1, y: Math.min(col.from, col.to) + j })) : [],
    );
  const xs = boxesOf(true);
  const os = boxesOf(false);
  const signals = pnfSignals(columns);
  const ys = [...xs, ...os].map((b) => b.y);
  const [bottom, top] = [Math.min(...ys) - 1, Math.max(...ys) + 1];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          showValues: "1",
          valuePosition: "middle",
          valueFontSize: "11",
          valueFontBold: "1",
          xAxisMinValue: "0.5",
          xAxisMaxValue: str(columns.length + 0.5),
          adjustVDiv: "0",
          yAxisMinValue: str(bottom),
          yAxisMaxValue: str(top),
          // One grid line for every ¥1 box, with a price label on every fifth.
          adjustDiv: "0",
          numDivLines: str(top - bottom - 1),
          yAxisValuesStep: "5",
          showXAxisValues: "0",
          vDivLineAlpha: "0",
          ...copyAttrs(set.copy),
          showLegend: "1",
        }),
        categories: [{ category: [{ label: " ", x: "0" }] }],
        dataset: [
          {
            seriesname: "Rising (X)",
            color: ctx.tone.gain,
            anchoralpha: "0",
            anchorbgalpha: "0",
            anchorradius: "1",
            data: xs.map((b) => ({ x: String(b.x), y: String(b.y), displayvalue: "X", valuefontcolor: ctx.tone.gain, tooltext: `Column ${b.x}, rising<br/>¥${b.y}` })),
          },
          {
            seriesname: "Falling (O)",
            color: ctx.tone.loss,
            anchorsides: "1",
            anchorradius: "4",
            anchorbgcolor: ctx.tone.loss,
            anchorbgalpha: "0",
            anchorbordercolor: ctx.tone.loss,
            anchorborderthickness: "2",
            data: os.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: `Column ${b.x}, falling<br/>¥${b.y}` })),
          },
          {
            seriesname: "Breakout box",
            color: ctx.palette[7],
            anchorsides: "4",
            anchorstartangle: "45",
            anchorradius: "9",
            anchorbgcolor: ctx.palette[7],
            anchorbgalpha: "0",
            anchorbordercolor: ctx.palette[7],
            anchorborderthickness: "2",
            data: signals.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: signalText(b) })),
          },
        ],
      },
      code: {
        before: [
          `const rates = ${JSON.stringify(rates.map(([, rate]) => rate))};`,
          PNF_CODE,
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    {",
            '      seriesname: "Rising (X)",',
            `      color: "${ctx.tone.gain}",`,
            '      anchoralpha: "0",',
            '      anchorbgalpha: "0",',
            '      anchorradius: "1",',
            `      data: xs.map((b) => ({ x: String(b.x), y: String(b.y), displayvalue: "X", valuefontcolor: "${ctx.tone.gain}", tooltext: \`Column \${b.x}, rising<br/>¥\${b.y}\` })),`,
            "    },",
            "    {",
            '      seriesname: "Falling (O)",',
            `      color: "${ctx.tone.loss}",`,
            '      anchorsides: "1",',
            '      anchorradius: "4",',
            `      anchorbgcolor: "${ctx.tone.loss}",`,
            '      anchorbgalpha: "0",',
            `      anchorbordercolor: "${ctx.tone.loss}",`,
            '      anchorborderthickness: "2",',
            '      data: os.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: `Column ${b.x}, falling<br/>¥${b.y}` })),',
            "    },",
            "    {",
            '      seriesname: "Breakout box",',
            `      color: "${ctx.palette[7]}",`,
            '      anchorsides: "4",',
            '      anchorstartangle: "45",',
            '      anchorradius: "9",',
            `      anchorbgcolor: "${ctx.palette[7]}",`,
            '      anchorbgalpha: "0",',
            `      anchorbordercolor: "${ctx.palette[7]}",`,
            '      anchorborderthickness: "2",',
            "      data: signals.map((b) => ({",
            "        x: String(b.x),",
            "        y: String(b.y),",
            '        showvalue: "0",',
            "        tooltext: b.rising ? `Double top: column ${b.x} rises above the last X column at ¥${b.y}` : `Double bottom: column ${b.x} falls below the last O column at ¥${b.y}`,",
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Columns of ¥1 boxes from ${rates.length} daily rates: X while the rate rises, O while it falls. A new column starts after a 3-box reversal.`,
      ["Column", "Direction", "From", "To"],
      columns.map((col, i) => [String(i + 1), col.rising ? "Rising (X)" : "Falling (O)", `¥${col.from}`, `¥${col.to}`]),
    ),
    ...cited(set),
  };
};

/** The weekly close as a kagi line: thick while it rises past the last high, thin while it falls past the last low. */
export const kagiChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const weeks = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          xAxisName: "Week",
          reversalPercentage: "1",
          rallyColor: ctx.tone.gain,
          declineColor: ctx.tone.loss,
          rallyThickness: "3",
          declineThickness: "1.5",
          showValues: "0",
          labelStep: "13",
          numVisiblePlot: str(weeks.length),
          yAxisMinValue: str(Math.floor(Math.min(...weeks.map((row) => row[4])) / 5) * 5),
          yAxisMaxValue: str(Math.ceil(Math.max(...weeks.map((row) => row[4])) / 5) * 5),
        }),
        data: weeks.map((row) => ({ label: `${dayText(row[0])} ${row[0].slice(2, 4)}`, value: str(row[4]) })),
      },
    },
    table: table(
      `The dollar's weekly close in yen, the last of each week's Federal Reserve noon rates (${weeks.length} weeks).`,
      ["Week of", "Close"],
      weeks.map((row) => [row[0], `¥${row[4].toFixed(2)}`]),
    ),
    ...cited(set),
  };
};
