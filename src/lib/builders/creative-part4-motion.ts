import { chart, mix, table, type Attrs, type Builder, type Live, type LiveHandle } from "@/lib/builders/shared";
import { json, list } from "@/lib/builders/creative-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { REALTIME_CREATIVE } from "@/lib/real-data/realtime-creative";

/*
 * Part 4 demos that move: each config holds one year, and live behaviour swaps in the next one with setJSONData.
 */

const PER_YEAR = 12;
const FRAME_MS = 70;
/** New data right after the first draw leaves FusionCharts with half-placed labels, so playing starts a moment later. */
const SETTLE_MS = 800;

type Listener = Parameters<NonNullable<LiveHandle["watch"]>>[0];

/**
 * Plays frames from the first year to the last: Play and Pause, a year slider, no autoplay for visitors who prefer
 * reduced motion, and the timer stops when the chart goes away.
 */
function yearPlayer(first: number, last: number, frame: (year: number) => Attrs): Live {
  return {
    controls: [
      { id: "play", kind: "toggle", label: "Play", on: true, labelOn: "Pause" },
      { id: "year", kind: "range", label: "Year", value: last, min: first, max: last, step: 1 },
    ],
    attach: (chart) => {
      const steps = (last - first) * PER_YEAR;
      let step = steps;
      let shown = last;
      let timer = 0;
      let listener: Listener = () => undefined;
      const show = () => {
        const year = first + step / PER_YEAR;
        chart.setJSONData?.(frame(year));
        if (Math.floor(year) !== shown) {
          shown = Math.floor(year);
          listener("year", shown);
        }
      };
      const pause = () => {
        window.clearInterval(timer);
        timer = 0;
      };
      const play = () => {
        pause();
        if (step >= steps) {
          step = 0;
          show();
        }
        timer = window.setInterval(() => {
          step = Math.min(steps, step + 1);
          show();
          if (step >= steps) {
            pause();
            listener("play", false);
          }
        }, FRAME_MS);
      };
      const autoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let start = autoplay ? window.setTimeout(play, SETTLE_MS) : 0;
      const hold = () => {
        window.clearTimeout(start);
        start = 0;
      };
      return {
        stop: () => {
          hold();
          pause();
        },
        set: (id, value) => {
          hold();
          if (id === "play") {
            if (value === true) play();
            else pause();
          }
          if (id === "year") {
            step = (Number(value) - first) * PER_YEAR;
            show();
          }
        },
        watch: (next) => {
          listener = next;
          next("play", timer !== 0 || start !== 0);
          next("year", shown);
        },
      };
    },
  };
}

/** The same playing for the Code tab: once through every year, unless the visitor prefers reduced motion. */
const playCode = (perYear: number, ms: number) =>
  [
    "const show = (year = last) => chart.setJSONData({ ...dataSource, ...frame(year) });",
    `const steps = (last - first) * ${perYear};`,
    "let step = 0;",
    "let timer = 0;",
    "const next = () => {",
    "  step += 1;",
    `  show(first + step / ${perYear});`,
    "  if (step >= steps) window.clearInterval(timer);",
    "};",
    "const start = window.setTimeout(() => {",
    '  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;',
    "  show(first);",
    `  timer = window.setInterval(next, ${ms});`,
    `}, ${SETTLE_MS});`,
    "return () => {",
    "  window.clearTimeout(start);",
    "  window.clearInterval(timer);",
    "};",
  ].join("\n");

/* Bar Chart Race */

const RACE_CODE = [
  "const frame = (year = last) => {",
  "  const k = Math.min(Math.floor(year - first), last - first - 1);",
  "  const t = year - first - k;",
  "  const data = names",
  "    .map((label, i) => ({ label, value: (values[i][k] + (values[i][k + 1] - values[i][k]) * t).toFixed(1), color: colors[i] }))",
  "    .sort((a, b) => Number(b.value) - Number(a.value));",
  "  const top = Number(data[0].value);",
  "  const items = [",
  '    { id: "year", type: "text", text: String(Math.floor(year)), x: "$canvasEndX-90", y: "$canvasEndY-44", fontsize: "52", bold: "1", color: pale },',
  "  ];",
  '  return { chart: { ...look, yAxisMaxValue: String(Math.ceil(top * 1.18)) }, data, annotations: { groups: [{ id: "year", items }] } };',
  "};",
].join("\n");

/**
 * Solar generation by country, year by year. China grows far past the rest, so the axis grows with the leader:
 * the bars keep their places against each other, and each one prints its value.
 */
export const barChartRace: Builder = (ctx) => {
  const set = REALTIME_CREATIVE["bar-chart-race"];
  const { first, last, items } = set.data;
  const p = ctx.palette;
  const colors = [p[5], p[3], p[6], p[11], p[0], p[2], p[4], p[1]];
  const pale = mix(ctx.ink.subtext, ctx.mode === "dark" ? "#14161d" : "#ffffff", 0.55);
  const names = items.map((c) => c.name);
  const values = items.map((c) => c.values);
  const look = chart(ctx, {
    ...copyAttrs(set.copy),
    // Room above the plot for the Play button and the year slider.
    chartTopMargin: "44",
    yAxisMinValue: "0",
    adjustDiv: "0",
    numDivLines: "4",
    // The axis grows every frame, so its numbers would never be round: the bars print their own values instead.
    showYAxisValues: "0",
    showValues: "1",
    decimals: "1",
    forceDecimals: "1",
    placeValuesInside: "0",
    plotSpacePercent: "22",
    showLegend: "0",
    drawCrossLine: "0",
    plotToolText: "<b>$label</b><br>$value from solar power",
  });
  const frame = (year = last) => {
    const k = Math.min(Math.floor(year - first), last - first - 1);
    const t = year - first - k;
    const data = names
      .map((label, i) => ({ label, value: (values[i][k] + (values[i][k + 1] - values[i][k]) * t).toFixed(1), color: colors[i] }))
      .sort((a, b) => Number(b.value) - Number(a.value));
    const top = Number(data[0].value);
    const items = [{ id: "year", type: "text", text: String(Math.floor(year)), x: "$canvasEndX-90", y: "$canvasEndY-44", fontsize: "52", bold: "1", color: pale }];
    return { chart: { ...look, yAxisMaxValue: String(Math.ceil(top * 1.18)) }, data, annotations: { groups: [{ id: "year", items }] } };
  };
  const dataSource: Attrs = { ...frame(last) };
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return {
    config: {
      type: ctx.meta.type,
      dataSource,
      live: yearPlayer(first, last, (year) => ({ ...dataSource, ...frame(year) })),
      code: {
        before: [
          `const names = ${list(names)};`,
          `const colors = ${list(colors)};`,
          `const pale = "${pale}";`,
          `const first = ${first};`,
          `const last = ${last};`,
          "const values = [",
          ...values.map((row) => `  ${list(row)},`),
          "];",
          `const look = ${json(look)};`,
          "",
          RACE_CODE,
        ].join("\n"),
        fields: { chart: "frame(last).chart", data: "frame(last).data", annotations: "frame(last).annotations" },
        live: playCode(PER_YEAR, FRAME_MS),
      },
    },
    table: table(
      "Electricity generated from solar power each year, in terawatt-hours.",
      ["Country", ...years.map(String)],
      items.map((c) => [c.name, ...c.values.map((v) => `${v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} TWh`)]),
    ),
    ...cited(set),
  };
};

/* Animated Bubble Chart */

const BUBBLE_CODE = [
  "const frame = (year = last) => {",
  "  const k = Math.min(Math.floor(year - first), last - first - 1);",
  "  const t = year - first - k;",
  "  const dataset = bodies.map((b, i) => {",
  "    const x = (b.distance[k] + (b.distance[k + 1] - b.distance[k]) * t).toFixed(1);",
  "    const y = (b.speed[k] + (b.speed[k + 1] - b.speed[k]) * t).toFixed(1);",
  "    const z = String(b.period);",
  "    const tooltext = [`<b>${b.name}</b>`, `Distance from the Sun: ${x} AU`, `Speed away from the Sun: ${y} km/s`, `One orbit: ${z} years`, ...b.moments].join(\"<br>\");",
  "    return { seriesname: b.name, color: colors[i], data: [{ x, y, z, tooltext }] };",
  "  });",
  "  const items = [",
  '    { id: "year", type: "text", text: String(Math.floor(year)), x: "$canvasEndX-90", y: "$canvasStartY+40", fontsize: "52", bold: "1", color: pale },',
  "  ];",
  '  return { dataset, annotations: { groups: [{ id: "year", showbelow: "1", items }] } };',
  "};",
].join("\n");

/** Four comets and Pluto, year by year: distance from the Sun across, speed away from it up the side, and the orbit's length as size. */
export const animatedBubbleChart: Builder = (ctx) => {
  const set = REALTIME_CREATIVE["animated-bubble-chart"];
  const { first, last, moments } = set.data;
  const bodies = set.data.bodies.map((b) => ({ ...b, moments: moments.filter((m) => m.body === b.name).map((m) => m.text) }));
  const p = ctx.palette;
  const colors = [p[3], p[1], p[2], p[0], p[5]];
  const pale = mix(ctx.ink.subtext, ctx.mode === "dark" ? "#14161d" : "#ffffff", 0.65);
  const frame = (year = last) => {
    const k = Math.min(Math.floor(year - first), last - first - 1);
    const t = year - first - k;
    const dataset = bodies.map((b, i) => {
      const x = (b.distance[k] + (b.distance[k + 1] - b.distance[k]) * t).toFixed(1);
      const y = (b.speed[k] + (b.speed[k + 1] - b.speed[k]) * t).toFixed(1);
      const z = String(b.period);
      const tooltext = [`<b>${b.name}</b>`, `Distance from the Sun: ${x} AU`, `Speed away from the Sun: ${y} km/s`, `One orbit: ${z} years`, ...b.moments].join("<br>");
      return { seriesname: b.name, color: colors[i], data: [{ x, y, z, tooltext }] };
    });
    const items = [{ id: "year", type: "text", text: String(Math.floor(year)), x: "$canvasEndX-90", y: "$canvasStartY+40", fontsize: "52", bold: "1", color: pale }];
    return { dataset, annotations: { groups: [{ id: "year", showbelow: "1", items }] } };
  };
  const ticks = [0, 10, 20, 30, 40, 50, 60];
  const dataSource: Attrs = {
    chart: chart(ctx, {
      ...copyAttrs(set.copy),
      // Room above the plot for the Play button and the year slider.
      chartTopMargin: "44",
      numberSuffix: " km/s",
      xNumberSuffix: " AU",
      xAxisMinValue: "0",
      xAxisMaxValue: "60",
      yAxisMinValue: "-30",
      yAxisMaxValue: "20",
      adjustDiv: "0",
      numDivLines: "4",
      bubbleScale: "1.3",
      plotFillAlpha: "75",
      showPlotBorder: "0",
      showLegend: "1",
      drawCrossLine: "0",
    }),
    categories: [{ category: ticks.map((x) => ({ label: `${x} AU`, x: String(x) })) }],
    trendlines: [{ line: [{ startValue: "0", color: ctx.ink.subtext, alpha: "60", thickness: "1", displayValue: " " }] }],
    ...frame(last),
  };
  const shown = [1980, 1990, 2000, 2010, 2020, 2030];
  return {
    config: {
      type: ctx.meta.type,
      dataSource,
      live: yearPlayer(first, last, (year) => ({ ...dataSource, ...frame(year) })),
      code: {
        before: [
          "const bodies = [",
          ...bodies.map(
            (b) =>
              `  { name: ${JSON.stringify(b.name)}, period: ${b.period}, moments: ${JSON.stringify(b.moments)},\n    distance: ${list(b.distance)},\n    speed: ${list(b.speed)} },`,
          ),
          "];",
          `const colors = ${list(colors)};`,
          `const pale = "${pale}";`,
          `const first = ${first};`,
          `const last = ${last};`,
          "",
          BUBBLE_CODE,
        ].join("\n"),
        fields: { categories: '[{ category: [0, 10, 20, 30, 40, 50, 60].map((x) => ({ label: `${x} AU`, x: String(x) })) }]', dataset: "frame(last).dataset", annotations: "frame(last).annotations" },
        live: playCode(PER_YEAR, FRAME_MS),
      },
    },
    table: table(
      "Distance from the Sun and speed away from it on 1 January, every ten years, with the time each orbit takes.",
      ["Body", "Year", "Distance from the Sun", "Speed away from the Sun", "One orbit"],
      bodies.flatMap((b) => shown.map((year) => [b.name, String(year), `${b.distance[year - first]} AU`, `${b.speed[year - first]} km/s`, `${b.period.toLocaleString("en-US")} years`])),
    ),
    ...cited(set),
  };
};
