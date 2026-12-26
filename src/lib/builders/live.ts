import { rng } from "@/lib/data";
import { categories, chart, str, table, values, type BuildContext, type Builder } from "@/lib/builders/shared";
import { cited, copyAttrs } from "@/lib/real-data";
import type { RealCopy } from "@/lib/real-data/types";
import { REALTIME, type Band, type Walk } from "@/lib/real-data/realtime";
import { sineValue, type FeedSpec, type ReplayFeedSpec, type SineFeedSpec } from "@/lib/realtime";

/*
 * The Real-time demos: real reference values, with movement that is simulated or replayed. Every chart says which in
 * its source line, after the publishers.
 */

/** Gauges update every second; the scrolling charts add a point a little faster, unless their data sets a pace. */
const GAUGE_MS = 1000;
const STREAM_MS = 800;
/** Points on a scrolling chart at once. */
const WINDOW = 30;

/** The title, the source line with what moves and how, and the axis names and units. */
const liveAttrs = (copy: RealCopy, live: string) => ({ ...copyAttrs(copy), subCaption: live });

/** The data summary of a live demo: the real values behind it, as label and value. */
const factTable = (caption: string, head: [string, string], facts: readonly (readonly string[])[]) =>
  table(caption, head, facts.map(([label, value]) => [label, value]));

/** A gauge's bands in theme colours. */
const colorRange = (ctx: BuildContext, bands: readonly Band[]) => ({
  color: bands.map((b) => ({ minValue: str(b.min), maxValue: str(b.max), code: ctx.palette[b.hue], label: b.label })),
});

/** A random step that bounces off the limits, as the live feed takes it. */
function bounce(value: number, s: Walk, random: number): number {
  let moved = value + (random - 0.5) * 2 * s.step;
  if (moved > s.max) moved = 2 * s.max - moved;
  if (moved < s.min) moved = 2 * s.min - moved;
  return Math.round(moved);
}

/** The opening window of a walk, the same on every visit: it starts at the real starting value. */
const walkWindow = (series: readonly Walk[], salt: number) =>
  series.map((s, k) => {
    const rand = rng(salt + k);
    let value = s.start;
    return Array.from({ length: WINDOW }, (_, i) => (i ? (value = bounce(value, s, rand())) : value));
  });

/** The look every scrolling chart shares: a window of points, a time label on every fourth one and slanted labels. */
function scrolling(ctx: BuildContext, attrs: Record<string, unknown>, labels: string[], series: { name: string; data: number[]; secondary?: boolean }[]) {
  const { type } = ctx.meta;
  return {
    chart: chart(ctx, {
      ...attrs,
      numDisplaySets: str(WINDOW),
      labelStep: "4",
      showRealTimeValue: "0",
      labelDisplay: "rotate",
      slantLabel: "1",
      showLegend: series.length > 1 ? "1" : "0",
      // Time labels or a legend, clear of the corner where FusionCharts prints its trial notice.
      chartBottomMargin: "28",
      ...(type === "realtimeline" || type === "realtimelinedy" ? { lineThickness: "2.5", anchorRadius: "3" } : {}),
      ...(type.includes("area") ? { plotFillAlpha: "55", drawAnchors: "0" } : {}),
      ...(type.includes("stacked") ? { showSum: "0" } : {}),
    }),
    categories: categories(labels),
    dataset: series.map((s) => ({ seriesname: s.name, ...(s.secondary ? { parentYAxis: "S" } : {}), data: values(s.data) })),
  };
}

/** A scrolling chart whose values move at random inside real limits: solar wind, and births every 5 seconds. */
const walking =
  (slug: "realtime-line" | "realtime-column" | "realtime-stacked-column", salt: number): Builder =>
  (ctx) => {
    const set = REALTIME[slug];
    const { series, intervalMs, live, facts } = set.data;
    const window = walkWindow(series, salt);
    // One series of columns takes the palette in turn, column by column, the way the gallery colours single series.
    const colourful = ctx.meta.type === "realtimecolumn";
    const feed: FeedSpec = {
      intervalMs,
      withLabel: true,
      series: series.map((s, k) => ({ ...s, start: window[k][WINDOW - 1] })),
      ...(colourful ? { colors: { list: [...ctx.palette], from: WINDOW % ctx.palette.length } } : {}),
    };
    const dataSource = scrolling(ctx, liveAttrs(set.copy, live), Array.from({ length: WINDOW }, () => ""), series.map((s, k) => ({ name: s.name, data: window[k] })));
    if (colourful) dataSource.dataset[0].data = dataSource.dataset[0].data.map((point, i) => ({ ...point, color: ctx.palette[i % ctx.palette.length] }));
    return {
      config: {
        type: ctx.meta.type,
        dataSource,
        feed,
      },
      table: factTable(`${set.copy.caption}: the real values. The moving values are simulated around them.`, ["Measure", "Value"], facts),
      ...cited(set),
    };
  };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

/** Apollo 11 from liftoff to orbit: a point every ten seconds of flight, between the measured keyframes. */
const apolloClimb: Builder = (ctx) => {
  const set = REALTIME["realtime-line-dual-axis"];
  const { keyframes, altitude, speed, live } = set.data;
  const last = keyframes[keyframes.length - 1].t;
  const times = [...Array.from({ length: Math.floor(last / 10) + 1 }, (_, i) => i * 10), last];
  const at = (t: number) => {
    const k = Math.max(0, keyframes.findIndex((f, i) => i === keyframes.length - 1 || keyframes[i + 1].t >= t));
    const a = keyframes[k];
    const b = keyframes[Math.min(k + 1, keyframes.length - 1)];
    const f = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
    return [Math.round((a.altitude + (b.altitude - a.altitude) * f) * 10) / 10, Math.round((a.speed + (b.speed - a.speed) * f) * 100) / 100];
  };
  const frames = times.map((t) => ({ label: clock(t), values: at(t) }));
  const shown = frames.slice(0, WINDOW);
  const feed: ReplayFeedSpec = { kind: "replay", intervalMs: STREAM_MS, frames, from: WINDOW };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: scrolling(
        ctx,
        {
          ...liveAttrs(set.copy, live),
          pYAxisName: altitude.name,
          sYAxisName: speed.name,
          numberSuffix: altitude.suffix,
          sNumberSuffix: speed.suffix,
          pYAxisMinValue: "0",
          pYAxisMaxValue: str(altitude.max),
          sYAxisMinValue: "0",
          sYAxisMaxValue: str(speed.max),
        },
        shown.map((f) => f.label),
        [
          { name: altitude.name, data: shown.map((f) => f.values[0]) },
          { name: speed.name, data: shown.map((f) => f.values[1]), secondary: true },
        ],
      ),
      feed,
    },
    table: table(
      "Apollo 11's climb to orbit on 16 July 1969, at the measured moments. The chart fills in every ten seconds between them.",
      ["Moment", "Time after liftoff", "Altitude", "Speed"],
      keyframes.map((f) => [f.event, `${clock(f.t)} (${f.t} s)`, `${f.altitude} km`, `${f.speed} km/s`]),
    ),
    ...cited(set),
  };
};

/** One summer day at Niagara in quarter hours, from midnight: the falls' share by the treaty's hours, with a small wobble. */
function niagaraDay(d: { dayMinimum: number; nightMinimum: number; dayFrom: number; dayTo: number }) {
  return Array.from({ length: 96 }, (_, i) => {
    const hour = i / 4;
    // The gates turn the falls up in the half hour before the day starts, and down in the 45 minutes after it ends.
    const day = hour >= d.dayFrom && hour <= d.dayTo ? 1 : hour > d.dayFrom - 0.5 && hour < d.dayFrom ? (hour - d.dayFrom + 0.5) * 2 : hour > d.dayTo && hour < d.dayTo + 0.75 ? 1 - (hour - d.dayTo) / 0.75 : 0;
    const wobble = 45 + 25 * Math.sin((2 * Math.PI * i) / 17) + 15 * Math.sin((2 * Math.PI * i) / 5.3);
    return {
      label: `${String(Math.floor(hour)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`,
      falls: Math.round(d.nightMinimum + (d.dayMinimum - d.nightMinimum) * day + wobble),
      river: 40 * Math.sin((2 * Math.PI * i) / 41) + 15 * Math.sin((2 * Math.PI * i) / 9),
    };
  });
}

/** The day starts on screen at 18:30, so the 22:00 step is in view from the first moment. */
const NIAGARA_FIRST = 74;

const niagara =
  (slug: "realtime-area" | "realtime-stacked-area"): Builder =>
  (ctx) => {
    const set = REALTIME[slug];
    const day = niagaraDay(set.data);
    const stacked = "river" in set.data;
    const flows = day.map((q) => {
      if (!("river" in set.data)) return [q.falls];
      const power = Math.round(set.data.river + q.river) - q.falls;
      const canada = Math.round(power / 2);
      return [q.falls, canada, power - canada];
    });
    const names = "series" in set.data ? set.data.series : ["Over the falls"];
    const order = Array.from({ length: day.length }, (_, k) => (NIAGARA_FIRST + k) % day.length);
    const frames = order.map((i) => ({ label: day[i].label, values: flows[i] }));
    const shown = frames.slice(0, WINDOW);
    const feed: ReplayFeedSpec = { kind: "replay", intervalMs: STREAM_MS, frames, from: WINDOW };
    return {
      config: {
        type: ctx.meta.type,
        dataSource: scrolling(
          ctx,
          { ...liveAttrs(set.copy, set.data.live), xAxisName: "Local time", ...(stacked ? {} : { plotFillAlpha: "60" }) },
          shown.map((f) => f.label),
          names.map((name, k) => ({ name, data: shown.map((f) => f.values[k]) })),
        ),
        feed,
      },
      table: factTable(
        stacked
          ? "The Niagara River's average flow and the 1950 treaty's minimums for the falls. The chart replays a summer day; its small movement is simulated."
          : "The least water the 1950 treaty lets go over Niagara Falls. The chart replays a summer day; its small movement is simulated.",
        [stacked ? "Measure" : "When", stacked ? "Flow" : "Flow over the falls"],
        set.data.facts,
      ),
      ...cited(set),
    };
  };

/** Bolt's 100 m in Berlin, a 10 m stretch a second: the blocks, the ten splits, then back to the blocks. */
const boltGauge: Builder = (ctx) => {
  const set = REALTIME["realtime-angular-gauge"];
  const { splits, bands, live } = set.data;
  const frames = [{ values: [0] }, ...splits.map((s) => ({ values: [s.kmh] })), { values: [0] }];
  // The dial opens on his fastest stretch, from 60 to 70 m, and the race carries on from there.
  const fastest = splits.reduce((best, s, i) => (s.kmh > splits[best].kmh ? i : best), 0);
  const feed: ReplayFeedSpec = { kind: "replay", intervalMs: GAUGE_MS, frames, from: fastest + 2 };
  const range = set.copy.range;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...liveAttrs(set.copy, live),
          lowerLimit: str(range.min),
          upperLimit: str(range.max),
          showValue: "1",
          valueBelowPivot: "1",
          gaugeInnerRadius: "62%",
          majorTMNumber: "6",
          majorTMColor: ctx.ink.label,
          majorTMAlpha: "40",
          tickValueDistance: "10",
          showGaugeBorder: "0",
          pivotRadius: "8",
          pivotFillColor: ctx.ink.text,
          // The first figure of the scale, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
        }),
        colorRange: colorRange(ctx, bands),
        dials: { dial: [{ value: str(splits[fastest].kmh), bgColor: ctx.ink.text, baseWidth: "8", radius: "82%", toolText: "Speed: $value km/h" }] },
      },
      feed,
    },
    table: table(
      "Usain Bolt's world record, 9.58 s in Berlin on 16 August 2009: the time and average speed over each 10 m.",
      ["Stretch", "Time", "Average speed"],
      splits.map((s) => [s.segment, `${s.seconds.toFixed(2)} s`, `${s.kmh.toFixed(1)} km/h`]),
    ),
    ...cited(set),
  };
};

/** Old Faithful: the minutes since the last eruption climb a minute a second, and start again at the next one. */
const geyserGauge: Builder = (ctx) => {
  const set = REALTIME["realtime-linear-gauge"];
  const { start, resetBetween, bands, facts, live } = set.data;
  const range = set.copy.range;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...liveAttrs(set.copy, live),
          lowerLimit: str(range.min),
          upperLimit: str(range.max),
          valueFontBold: "1",
          pointerOnLatestValue: "1",
          gaugeRoundRadius: "5",
          ticksBelowGauge: "1",
          majorTMNumber: "8",
          minorTMNumber: "1",
          majorTMColor: ctx.ink.label,
          chartTopMargin: "16",
          // Room below the ticks, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
          showGaugeBorder: "0",
        }),
        colorRange: colorRange(ctx, bands),
        pointers: { pointer: [{ value: str(start), toolText: "$value minutes since the last eruption" }] },
      },
      feed: { kind: "counter", intervalMs: GAUGE_MS, start, step: 1, resetBetween },
    },
    table: factTable("Old Faithful's eruptions: the real timings behind the gauge's bands.", ["Measure", "Value"], facts),
    ...cited(set),
  };
};

/** A Martian day at Gale crater: the air warms from the pre-dawn low to the afternoon high and cools again. */
const marsThermometer: Builder = (ctx) => {
  const set = REALTIME["realtime-thermometer"];
  const { low, high, period, facts, live } = set.data;
  const range = set.copy.range;
  const feed: SineFeedSpec = { kind: "sine", intervalMs: GAUGE_MS, mean: (low + high) / 2, amplitude: (high - low) / 2, period, tick: 0, decimals: 0 };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...liveAttrs(set.copy, live),
          lowerLimit: str(range.min),
          upperLimit: str(range.max),
          thmFillColor: ctx.palette[3],
          showGaugeBorder: "0",
          majorTMNumber: "6",
          showValue: "1",
          valueFontBold: "1",
          // Room below the bulb for the value, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        value: str(sineValue(feed, feed.tick)),
      },
      feed,
    },
    table: factTable("Air temperature at Gale crater in Curiosity's first months on Mars.", ["Measure", "Value"], facts),
    ...cited(set),
  };
};

const realtimeGauges: Record<string, Builder> = {
  angulargauge: boltGauge,
  hlineargauge: geyserGauge,
  thermometer: marsThermometer,
};

/** The Real-time gauges, each with its own data: the gauge demos' builders stay with their own group. */
export const realtimeVariant = (base: Builder | undefined): Builder | undefined =>
  base && ((ctx) => (realtimeGauges[ctx.meta.type] ?? base)(ctx));

/** The northern lights alert: one light whose colour follows the Kp index. */
export const bulb: Builder = (ctx) => {
  const set = REALTIME["realtime-bulb"];
  const { walk, bands, live } = set.data;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...liveAttrs(set.copy, live),
          lowerLimit: str(set.copy.range.min),
          upperLimit: str(set.copy.range.max),
          showValue: "1",
          valueFontBold: "1",
          is3D: "0",
          placeValuesInside: "1",
          plotToolText: "Kp <b>$value</b>: $label",
          // The bulb is round and wide, so it stops above the trial notice.
          chartBottomMargin: "36",
        }),
        colorRange: colorRange(ctx, bands),
        value: str(walk.start),
      },
      feed: { intervalMs: GAUGE_MS, withLabel: false, series: [walk] },
    },
    table: table(
      "The Kp index of geomagnetic activity and what each range means for the northern lights.",
      ["Kp", "Status"],
      bands.map((b) => [`${b.min} to ${b.max}`, b.label]),
    ),
    ...cited(set),
  };
};

/** The tide at Burntcoat Head, filling and emptying the tank once every 12 hours 25 minutes. */
export const cylinder: Builder = (ctx) => {
  const set = REALTIME["realtime-cylinder"];
  const { period, facts, live } = set.data;
  // The tank opens close to high tide.
  const feed: SineFeedSpec = { kind: "sine", intervalMs: GAUGE_MS, mean: set.data.range / 2, amplitude: set.data.range / 2, period, tick: 10, decimals: 1 };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...liveAttrs(set.copy, live),
          lowerLimit: str(set.copy.range.min),
          upperLimit: str(set.copy.range.max),
          cylFillColor: ctx.palette[4],
          cylGlassColor: "#ffffff",
          cylRadius: "60",
          showValue: "1",
          valueFontBold: "1",
          showTickMarks: "1",
          showTickValues: "1",
          majorTMNumber: "9",
          chartBottomMargin: "26",
        }),
        value: str(sineValue(feed, feed.tick)),
      },
      feed,
    },
    table: factTable("The tides at Burntcoat Head, Nova Scotia.", ["Measure", "Value"], facts),
    ...cited(set),
  };
};

/** The scrolling demos by chart type: solar wind, Niagara Falls and births. */
const SINGLE: Record<string, Builder> = {
  realtimeline: walking("realtime-line", 131),
  realtimearea: niagara("realtime-area"),
  realtimecolumn: walking("realtime-column", 137),
};

const STACKED: Record<string, Builder> = {
  realtimestackedarea: niagara("realtime-stacked-area"),
  realtimestackedcolumn: walking("realtime-stacked-column", 139),
};

export const realtimeSingle: Builder = (ctx) => SINGLE[ctx.meta.type](ctx);
export const realtimeStacked: Builder = (ctx) => STACKED[ctx.meta.type](ctx);
export const realtimeDual: Builder = apolloClimb;
