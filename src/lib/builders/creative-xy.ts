import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { blankAxes, json, list, longList, MONTHS } from "@/lib/builders/creative-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_CREATIVE } from "@/lib/real-data/custom-creative";
import { XY_CREATIVE } from "@/lib/real-data/xy-creative";

/* XY & Distribution */

const RIDGE_STEP = 4;
/** The height of a curve per unit of probability: the narrowest month peaks a little over two rows above its baseline. */
const RIDGE_SCALE = 20;

/**
 * Twelve bell curves, one per month from its average and spread, each lifted by its own offset. The top curve comes
 * first, so each lower one covers the foot of the one above. The colours run from cold blue to warm orange.
 */
export const ridgeline: Builder = (ctx) => {
  const set = XY_CREATIVE["ridgeline-chart"];
  const { months } = set.data;
  const fmt = unitText(set.copy);
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const names = months.map((m) => m.name.slice(0, 3));
  const means = months.map((m) => m.mean);
  const spreads = months.map((m) => m.sd);
  const tips = months.map(
    (m) =>
      `<b>${m.name}</b><br/>Average daily high: ${fmt(m.mean)}<br/>Two years in three: ${fmt(tenth(m.mean - m.sd))} to ${fmt(tenth(m.mean + m.sd))}<br/>Coolest in ${m.coolestYear}, warmest in ${m.warmestYear}`,
  );
  const degrees = Array.from({ length: 49 }, (_, i) => 1 + i / 2);
  const density = (x = 0, mean = 0, sd = 1) => (RIDGE_SCALE * Math.exp(-((x - mean) ** 2) / (2 * sd * sd))) / (sd * Math.sqrt(2 * Math.PI));
  const lo = Math.min(...means);
  const hi = Math.max(...means);
  const colors = means.map((m) => mix(ctx.palette[3], ctx.palette[2], (m - lo) / (hi - lo || 1)));
  const unit = set.copy.suffix;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy, false),
          showYAxisValues: "0",
          numDivLines: "0",
          divLineAlpha: "0",
          yAxisMinValue: "0",
          yAxisMaxValue: String((months.length - 1) * RIDGE_STEP + 10),
          showLegend: "0",
          drawAnchors: "0",
          plotFillAlpha: "100",
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "1.5",
          plotBorderAlpha: "100",
          labelDisplay: "none",
          valueFontColor: ctx.ink.text,
          valueFontSize: "11",
          valueFontBold: "1",
          drawCrossLine: "0",
        }),
        categories: [{ category: degrees.map((x) => ({ label: x % 5 === 0 ? `${x}${unit}` : "" })) }],
        dataset: names.map((month, m) => {
          const offset = (names.length - 1 - m) * RIDGE_STEP;
          return {
            seriesname: month,
            color: colors[m],
            data: degrees.map((x, i) => ({
              value: (offset + density(x, means[m], spreads[m])).toFixed(2),
              toolText: tips[m],
              ...(i === 3 ? { showValue: "1", displayValue: month } : {}),
            })),
          };
        }),
      },
      code: {
        before: [
          `const months = ${list(names)};`,
          `const means = ${list(means)};`,
          `const spreads = ${list(spreads)};`,
          `const colors = ${list(colors)};`,
          `const tips = [\n${tips.map((t) => `  ${json(t)},`).join("\n")}\n];`,
          `const step = ${RIDGE_STEP};`,
          "const degrees = Array.from({ length: 49 }, (_, i) => 1 + i / 2);",
          `const density = (x = 0, mean = 0, sd = 1) => (${RIDGE_SCALE} * Math.exp(-((x - mean) ** 2) / (2 * sd * sd))) / (sd * Math.sqrt(2 * Math.PI));`,
        ].join("\n"),
        fields: {
          categories: `[{ category: degrees.map((x) => ({ label: x % 5 === 0 ? \`\${x}${unit}\` : "" })) }]`,
          dataset: [
            "months.map((month, m) => {",
            "    const offset = (months.length - 1 - m) * step;",
            "    return {",
            "      seriesname: month,",
            "      color: colors[m],",
            "      data: degrees.map((x, i) => ({",
            "        value: (offset + density(x, means[m], spreads[m])).toFixed(2),",
            "        toolText: tips[m],",
            '        ...(i === 3 ? { showValue: "1", displayValue: month } : {}),',
            "      })),",
            "    };",
            "  })",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: each month's average over ${months[0].years} years, and the range of two years in three.`,
      [set.copy.category ?? "Month", "Average daily high", "Two years in three", "Coolest year", "Warmest year"],
      months.map((m) => [m.name, fmt(m.mean), `${fmt(tenth(m.mean - m.sd))} to ${fmt(tenth(m.mean + m.sd))}`, String(m.coolestYear), String(m.warmestYear)]),
    ),
    ...cited(set),
  };
};

const PARLIAMENT_ROWS = 8;
/** Half the width of the x-axis, wide enough that the half circle comes out round under the title. */
const PARLIAMENT_X = 1.14;

/** Seats on curved rows: each row gets seats in proportion to its length, then all seats are sorted by angle and handed out in order. */
function seatPlaces(total: number, rows: number) {
  const radii = Array.from({ length: rows }, (_, i) => 0.42 + (0.58 * i) / (rows - 1));
  const sumR = radii.reduce((sum, r) => sum + r, 0);
  const exact = radii.map((r) => (total * r) / sumR);
  const perRow = exact.map((e) => Math.floor(e));
  const missing = total - perRow.reduce((sum, n) => sum + n, 0);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - perRow[b] - (exact[a] - perRow[a]));
  for (let k = 0; k < missing; k++) perRow[order[k]] += 1;
  return radii
    .flatMap((r, i) =>
      Array.from({ length: perRow[i] }, (_, j) => {
        const angle = Math.PI * (1 - j / (perRow[i] - 1));
        return { x: r * Math.cos(angle), y: 0.06 + r * Math.sin(angle), angle };
      }),
    )
    .sort((a, b) => b.angle - a.angle);
}

/** Every National Olympic Committee as one seat, coloured by its continental association. */
export const parliament: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE["parliament-chart"];
  const groups = [...set.data.categories];
  const seats = set.data.series[0].values;
  const unit = set.data.series[0].name.toLowerCase();
  const p = ctx.palette;
  const colors = [p[5], p[0], p[7], p[1], p[3]];
  const total = seats.reduce((sum, s) => sum + s, 0);
  const places = seatPlaces(total, PARLIAMENT_ROWS);
  const starts = seats.map((_, k) => seats.slice(0, k).reduce((sum, s) => sum + s, 0));
  const seat = { anchorSides: "0", anchorRadius: "6", anchorBorderThickness: "0", anchorAlpha: "100", anchorBgAlpha: "100" };
  const label = { seriesname: "Labels", drawAnchors: "0", showValues: "1", includeInLegend: "0" };
  // Two lines, so the label fits inside the innermost row on a chart as narrow as its 560 px minimum.
  const centre = `${total} National{br}Olympic Committees`;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...blankAxes,
          xAxisMinValue: String(-PARLIAMENT_X),
          xAxisMaxValue: String(PARLIAMENT_X),
          yAxisMinValue: "0",
          yAxisMaxValue: "1.1",
          showLegend: "1",
          valueFontColor: ctx.ink.label,
          valueFontSize: "13",
          // Lifts the one-row legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        dataset: [
          ...groups.map((name, k) => ({
            seriesname: `${name} (${seats[k]})`,
            color: colors[k],
            anchorBgColor: colors[k],
            ...seat,
            data: places.slice(starts[k], starts[k] + seats[k]).map((s) => ({ x: s.x.toFixed(3), y: s.y.toFixed(3), toolText: `<b>${name}</b><br/>${seats[k]} ${unit}` })),
          })),
          { ...label, data: [{ x: "0", y: "0.18", displayValue: centre }] },
        ],
      },
      code: {
        before: [
          `const groups = ${list(groups)};`,
          `const seats = ${list(seats)};`,
          `const colors = ${list(colors)};`,
          `const seat = ${json(seat)};`,
          `const label = ${json(label)};`,
          `const rows = ${PARLIAMENT_ROWS};`,
          "const total = seats.reduce((sum, s) => sum + s, 0);",
          "const radii = Array.from({ length: rows }, (_, i) => 0.42 + (0.58 * i) / (rows - 1));",
          "const sumR = radii.reduce((sum, r) => sum + r, 0);",
          "const exact = radii.map((r) => (total * r) / sumR);",
          "const perRow = exact.map((e) => Math.floor(e));",
          "const missing = total - perRow.reduce((sum, n) => sum + n, 0);",
          "const order = exact.map((_, i) => i).sort((a, b) => exact[b] - perRow[b] - (exact[a] - perRow[a]));",
          "for (let k = 0; k < missing; k++) perRow[order[k]] += 1;",
          "const places = radii",
          "  .flatMap((r, i) =>",
          "    Array.from({ length: perRow[i] }, (_, j) => {",
          "      const angle = Math.PI * (1 - j / (perRow[i] - 1));",
          "      return { x: r * Math.cos(angle), y: 0.06 + r * Math.sin(angle), angle };",
          "    }),",
          "  )",
          "  .sort((a, b) => b.angle - a.angle);",
          "const starts = seats.map((_, k) => seats.slice(0, k).reduce((sum, s) => sum + s, 0));",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    ...groups.map((name, k) => ({",
            "      seriesname: `${name} (${seats[k]})`,",
            "      color: colors[k],",
            "      anchorBgColor: colors[k],",
            "      ...seat,",
            `      data: places.slice(starts[k], starts[k] + seats[k]).map((s) => ({ x: s.x.toFixed(3), y: s.y.toFixed(3), toolText: \`<b>\${name}</b><br/>\${seats[k]} ${unit}\` })),`,
            "    })),",
            `    { ...label, data: [{ x: "0", y: "0.18", displayValue: \`\${total} National{br}Olympic Committees\` }] },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: ${total} in all.`,
      [set.copy.category, set.data.series[0].name, "Share"],
      groups.map((name, k) => [name, String(seats[k]), `${Math.round((1000 * seats[k]) / total) / 10}%`]),
    ),
    ...cited(set),
  };
};

/** Canvas pixels per unit at the usual card size, so the loop keeps dots one dot width apart on screen. */
const BEE_PX_X = 210;
const BEE_PX_Y = 5;

/** A list of names as code, a fixed count on each line. */
function nameList(items: readonly string[], perLine: number, indent: number): string {
  const lines: string[] = [];
  for (let i = 0; i < items.length; i += perLine) lines.push(`${" ".repeat(indent)}${items.slice(i, i + perLine).map((s) => json(s)).join(", ")},`);
  return `[\n${lines.join("\n")}\n${" ".repeat(indent - 2)}]`;
}

/**
 * The age of every science and economics Nobel laureate on award day, one dot each. Each dot starts on its prize's
 * centre line and moves sideways, a step at a time, until it touches no dot placed before it.
 */
export const beeswarm: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE["beeswarm-plot"];
  const { groups, ages, names } = set.data;
  const colors = ctx.palette.slice(0, groups.length);
  const swarm = ages.map((values, g) => {
    const people = values.map((age, i) => ({ age, name: names[g][i] })).sort((a, b) => a.age - b.age);
    const xs = people.map(() => 0);
    people.forEach((person, i) => {
      for (let k = 0; k < 120; k++) {
        const x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.01;
        const free = people.slice(0, i).every((other, j) => ((xs[j] - x) * BEE_PX_X) ** 2 + ((other.age - person.age) * BEE_PX_Y) ** 2 >= 12 ** 2);
        if (free) {
          xs[i] = x;
          break;
        }
      }
    });
    return people.map((person, i) => ({ ...person, x: g + 1 + xs[i] }));
  });
  const dot = { anchorSides: "0", anchorRadius: "5", anchorAlpha: "100", anchorBgAlpha: "100", anchorBorderColor: surface(ctx.mode), anchorBorderThickness: "1" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          xAxisMinValue: "0.5",
          xAxisMaxValue: "4.5",
          yAxisMinValue: "30",
          yAxisMaxValue: "100",
          numDivLines: "6",
          adjustDiv: "0",
          showLegend: "0",
          showVDivLines: "0",
          drawCrossLine: "0",
        }),
        categories: [{ verticalLineAlpha: "0", category: groups.map((label, g) => ({ label, x: String(g + 1), showVerticalLine: "0" })) }],
        dataset: groups.map((name, g) => ({
          seriesname: name,
          color: colors[g],
          anchorBgColor: colors[g],
          ...dot,
          data: swarm[g].map((s) => ({ x: s.x.toFixed(3), y: String(s.age), toolText: `<b>${s.name}</b><br/>${name}: ${s.age} years` })),
        })),
      },
      code: {
        before: [
          `const groups = ${list(groups)};`,
          `const ages = [\n${ages.map((a) => `  ${longList(a, 23, 4)},`).join("\n")}\n];`,
          `const names = [\n${names.map((n) => `  ${nameList(n, 6, 4)},`).join("\n")}\n];`,
          `const colors = ${list(colors)};`,
          `const dot = ${json(dot)};`,
          `const pxX = ${BEE_PX_X};`,
          `const pxY = ${BEE_PX_Y};`,
          "const swarm = ages.map((values, g) => {",
          "  const people = values.map((age, i) => ({ age, name: names[g][i] })).sort((a, b) => a.age - b.age);",
          "  const xs = people.map(() => 0);",
          "  people.forEach((person, i) => {",
          "    for (let k = 0; k < 120; k++) {",
          "      const x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.01;",
          "      const free = people.slice(0, i).every((other, j) => ((xs[j] - x) * pxX) ** 2 + ((other.age - person.age) * pxY) ** 2 >= 12 ** 2);",
          "      if (free) {",
          "        xs[i] = x;",
          "        break;",
          "      }",
          "    }",
          "  });",
          "  return people.map((person, i) => ({ ...person, x: g + 1 + xs[i] }));",
          "});",
        ].join("\n"),
        fields: {
          categories: '[{ verticalLineAlpha: "0", category: groups.map((label, g) => ({ label, x: String(g + 1), showVerticalLine: "0" })) }]',
          dataset: [
            "groups.map((name, g) => ({",
            "    seriesname: name,",
            "    color: colors[g],",
            "    anchorBgColor: colors[g],",
            "    ...dot,",
            "    data: swarm[g].map((s) => ({ x: s.x.toFixed(3), y: String(s.age), toolText: `<b>${s.name}</b><br/>${name}: ${s.age} years` })),",
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}, 2010 to 2026.`,
      [set.copy.category, "Laureate", set.copy.yAxis],
      groups.flatMap((name, g) => names[g].map((person, i) => [name, person, `${ages[g][i]} years`])),
    ),
    ...cited(set),
  };
};

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const WIND_RINGS = [10, 20, 30];
/** Plot width over height in the frame of the polar and spiral charts at full size, under the title, so circles come out round. */
const ROUND_ASPECT = 1.327;

/** Grey rings, spokes and labels drawn as scatter series without markers, so they take no hover and stay out of the legend. */
const helpers = (ctx: Parameters<Builder>[0]) => ({
  grid: { includeInLegend: "0", drawLine: "1", drawAnchors: "0", lineThickness: "1", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.35) },
  label: { seriesname: "Labels", includeInLegend: "0", drawAnchors: "0", showValues: "1" },
});

/**
 * One dot a day for the wind at Mumbai airport, placed by compass direction and speed: x is the speed times the sine
 * of the angle, y the speed times its cosine.
 */
export const polar: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE["polar-scatter"];
  const seasons = set.data.seasons.map((s) => ({ name: s.name, angles: s.readings.map((r) => r[0]), speeds: s.readings.map((r) => r[1]) }));
  const unit = set.copy.suffix;
  const outer = WIND_RINGS[WIND_RINGS.length - 1];
  const reach = outer + 8;
  const colors = [ctx.palette[3], ctx.palette[2]];
  const { grid, label } = helpers(ctx);
  const dot = { anchorSides: "0", anchorRadius: "5", anchorAlpha: "100", anchorBgAlpha: "90", anchorBorderColor: surface(ctx.mode), anchorBorderThickness: "1" };
  const toXY = (angle: number, r: number) => ({ x: (r * Math.sin((angle * Math.PI) / 180)).toFixed(2), y: (r * Math.cos((angle * Math.PI) / 180)).toFixed(2) });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          // The axes are hidden, and the tooltips and labels print their own units.
          ...copyAttrs(set.copy, false),
          ...blankAxes,
          xAxisMinValue: String(-reach * ROUND_ASPECT),
          xAxisMaxValue: String(reach * ROUND_ASPECT),
          yAxisMinValue: String(-reach),
          yAxisMaxValue: String(reach),
          valueFontColor: ctx.ink.label,
          valueFontSize: "11",
        }),
        dataset: [
          ...WIND_RINGS.map((r) => ({ ...grid, seriesname: `${r}${unit}`, data: Array.from({ length: 73 }, (_, k) => toXY(k * 5, r)) })),
          { ...grid, seriesname: "Directions", data: COMPASS.flatMap((_, k) => [toXY(0, 0), toXY(k * 45, outer)]) },
          {
            ...label,
            data: [...COMPASS.map((name, k) => ({ ...toXY(k * 45, outer + 4), displayValue: name })), ...WIND_RINGS.map((r) => ({ ...toXY(9, r + 1), displayValue: `${r}` }))],
          },
          ...seasons.map((s, i) => ({
            seriesname: s.name,
            ...dot,
            color: colors[i],
            anchorBgColor: colors[i],
            data: s.angles.map((a, j) => ({ ...toXY(a, s.speeds[j]), toolText: `<b>${s.name}, day ${j + 1}</b><br/>From ${COMPASS[Math.round(a / 45) % 8]} (${a}°), ${s.speeds[j]}${unit}` })),
          })),
        ],
      },
      code: {
        before: [
          "const seasons = [",
          ...seasons.map((s) => `  {\n    name: ${json(s.name)},\n    angles: ${longList(s.angles, 16, 6)},\n    speeds: ${longList(s.speeds, 16, 6)},\n  },`),
          "];",
          `const compass = ${list(COMPASS)};`,
          `const rings = ${list(WIND_RINGS)};`,
          "const outer = rings[rings.length - 1];",
          `const colors = ${list(colors)};`,
          `const grid = ${json(grid)};`,
          `const label = ${json(label)};`,
          `const dot = ${json(dot)};`,
          "const toXY = (angle = 0, r = 0) => ({ x: (r * Math.sin((angle * Math.PI) / 180)).toFixed(2), y: (r * Math.cos((angle * Math.PI) / 180)).toFixed(2) });",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            `    ...rings.map((r) => ({ ...grid, seriesname: \`\${r}${unit}\`, data: Array.from({ length: 73 }, (_, k) => toXY(k * 5, r)) })),`,
            '    { ...grid, seriesname: "Directions", data: compass.flatMap((_, k) => [toXY(0, 0), toXY(k * 45, outer)]) },',
            "    {",
            "      ...label,",
            "      data: [...compass.map((name, k) => ({ ...toXY(k * 45, outer + 4), displayValue: name })), ...rings.map((r) => ({ ...toXY(9, r + 1), displayValue: `${r}` }))],",
            "    },",
            "    ...seasons.map((s, i) => ({",
            "      seriesname: s.name,",
            "      ...dot,",
            "      color: colors[i],",
            "      anchorBgColor: colors[i],",
            `      data: s.angles.map((a, j) => ({ ...toXY(a, s.speeds[j]), toolText: \`<b>\${s.name}, day \${j + 1}</b><br/>From \${compass[Math.round(a / 45) % 8]} (\${a}°), \${s.speeds[j]}${unit}\` })),`,
            "    })),",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Daily wind at Mumbai airport: the direction it came from and its mean speed. ${seasons.map((s) => `${s.name} averaged ${Math.round(s.speeds.reduce((a, b) => a + b, 0) / s.speeds.length)}${unit}`).join(", ")}.`,
      ["Day", ...seasons.map((s) => s.name)],
      seasons[0].angles.map((_, j) => [String(j + 1), ...seasons.map((s) => `${COMPASS[Math.round(s.angles[j] / 45) % 8]} ${s.angles[j]}°, ${s.speeds[j]}${unit}`)]),
    ),
    ...cited(set),
  };
};

/** The spiral's plot is a little shorter than the polar chart's, as its legend sits higher. */
const SPIRAL_ASPECT = 1.334;

const SPIRAL_LEVELS = [
  { name: "Below 5°C", max: 5 },
  { name: "5 to 12°C", max: 12 },
  { name: "12 to 19°C", max: 19 },
  { name: "19°C or more", max: Infinity },
];

/**
 * Five years of weekly temperatures at De Bilt. One turn a year: the angle is the week of the year and the radius
 * grows with every week, so each year is one ring further out.
 */
export const spiral: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE["spiral-plot"];
  const { start } = set.data;
  const temps = [...set.data.weeks];
  const fmt = unitText(set.copy);
  const p = ctx.palette;
  const colors = [p[3], p[4], p[7], p[2]];
  const sizes = [3, 4, 5, 6];
  const { label } = helpers(ctx);
  const guide = { seriesname: "Weeks", includeInLegend: "0", drawLine: "1", drawAnchors: "0", lineThickness: "1", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.3) };
  const dot = { anchorSides: "0", anchorAlpha: "100", anchorBgAlpha: "100", anchorBorderThickness: "0" };
  const spot = temps.map((t, i) => {
    const angle = ((i % 52) / 52) * 2 * Math.PI;
    const r = 20 + (70 * i) / temps.length;
    return { x: (r * Math.sin(angle)).toFixed(2), y: (r * Math.cos(angle)).toFixed(2), t, week: (i % 52) + 1, year: start + Math.floor(i / 52), level: SPIRAL_LEVELS.findIndex((l) => t < l.max) };
  });
  const rim = (k: number) => ({ x: (100 * Math.sin(((k + 0.5) / 12) * 2 * Math.PI)).toFixed(2), y: (100 * Math.cos(((k + 0.5) / 12) * 2 * Math.PI) - 2).toFixed(2) });
  const years = temps.length / 52;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          // The axes are hidden, and the tooltips and labels print their own units.
          ...copyAttrs(set.copy, false),
          ...blankAxes,
          xAxisMinValue: String(-108 * SPIRAL_ASPECT),
          xAxisMaxValue: String(108 * SPIRAL_ASPECT),
          yAxisMinValue: "-108",
          yAxisMaxValue: "108",
          valueFontColor: ctx.ink.label,
          valueFontSize: "11",
          // Lifts the four-item legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        dataset: [
          { ...guide, data: spot.map((s) => ({ x: s.x, y: s.y })) },
          { ...label, data: MONTHS.map((m, k) => ({ ...rim(k), displayValue: m })) },
          ...SPIRAL_LEVELS.map((l, k) => ({
            seriesname: l.name,
            ...dot,
            anchorRadius: String(sizes[k]),
            color: colors[k],
            anchorBgColor: colors[k],
            data: spot.filter((s) => s.level === k).map((s) => ({ x: s.x, y: s.y, toolText: `<b>Week ${s.week}, ${s.year}</b><br/>${s.t}°C` })),
          })),
        ],
      },
      code: {
        before: [
          `const temps = ${longList(temps, 13)};`,
          `const start = ${start};`,
          `const months = ${list(MONTHS)};`,
          "const levels = [",
          '  { name: "Below 5°C", max: 5 },',
          '  { name: "5 to 12°C", max: 12 },',
          '  { name: "12 to 19°C", max: 19 },',
          '  { name: "19°C or more", max: Infinity },',
          "];",
          `const colors = ${list(colors)};`,
          `const sizes = ${list(sizes)};`,
          `const guide = ${json(guide)};`,
          `const label = ${json(label)};`,
          `const dot = ${json(dot)};`,
          "const spot = temps.map((t, i) => {",
          "  const angle = ((i % 52) / 52) * 2 * Math.PI;",
          "  const r = 20 + (70 * i) / temps.length;",
          "  return { x: (r * Math.sin(angle)).toFixed(2), y: (r * Math.cos(angle)).toFixed(2), t, week: (i % 52) + 1, year: start + Math.floor(i / 52), level: levels.findIndex((l) => t < l.max) };",
          "});",
          "const rim = (k = 0) => ({ x: (100 * Math.sin(((k + 0.5) / 12) * 2 * Math.PI)).toFixed(2), y: (100 * Math.cos(((k + 0.5) / 12) * 2 * Math.PI) - 2).toFixed(2) });",
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    { ...guide, data: spot.map((s) => ({ x: s.x, y: s.y })) },",
            "    { ...label, data: months.map((m, k) => ({ ...rim(k), displayValue: m })) },",
            "    ...levels.map((l, k) => ({",
            "      seriesname: l.name,",
            "      ...dot,",
            "      anchorRadius: String(sizes[k]),",
            "      color: colors[k],",
            "      anchorBgColor: colors[k],",
            "      data: spot.filter((s) => s.level === k).map((s) => ({ x: s.x, y: s.y, toolText: `<b>Week ${s.week}, ${s.year}</b><br/>${s.t}°C` })),",
            "    })),",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}: the mean temperature of each ISO week, one column a year.`,
      ["Week", ...Array.from({ length: years }, (_, y) => String(start + y))],
      Array.from({ length: 52 }, (_, w) => [String(w + 1), ...Array.from({ length: years }, (_, y) => fmt(temps[y * 52 + w]))]),
    ),
    ...cited(set),
  };
};
