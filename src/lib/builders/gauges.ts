import { chart, mix, str, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { bulb, cylinder, realtimeDual, realtimeSingle, realtimeStacked } from "@/lib/builders/live";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { GAUGE_DIALS, GAUGE_SHAPES, type Tone } from "@/lib/real-data/gauges";

type DialSet = (typeof GAUGE_DIALS)[string];

/** A gauge demo's dataset. Every demo of the dial, bullet and LED builders has one. */
function dialOf(slug: string): DialSet {
  const set = GAUGE_DIALS[slug];
  if (!set) throw new Error(`No real data for "${slug}"`);
  return set;
}

/** A band's colour: a palette position, a status tone, or a faint grey for the stretch of the scale no one has reached. */
const toneColour = (ctx: BuildContext, tone: Tone) =>
  tone === "rest" ? mix(surface(ctx.mode), ctx.ink.subtext, ctx.mode === "dark" ? 0.3 : 0.22) : typeof tone === "number" ? ctx.palette[tone] : ctx.tone[tone];

/** The colour bands of a gauge; `strength` below 1 pales them, so a bar drawn over them stands out. */
const dialBands = (ctx: BuildContext, list: DialSet["data"]["bands"], strength = 1) =>
  list.map((b) => ({
    minValue: str(b.min),
    maxValue: str(b.max),
    code: strength < 1 ? mix(surface(ctx.mode), toneColour(ctx, b.tone), strength) : toneColour(ctx, b.tone),
  }));

/** Major tick marks at a round step: the fewest, from four steps up, that fall on 1, 2, 2.5 or 5 times a power of ten. */
function ticks(lower: number, upper: number): string {
  const round = (step: number) => {
    const scale = 10 ** Math.floor(Math.log10(step));
    return [1, 2, 2.5, 5, 10].some((m) => Math.abs(step / scale - m) < 1e-9);
  };
  for (let n = 4; n <= 14; n++) if (round((upper - lower) / n)) return str(n + 1);
  return "6";
}

/** A gauge's data summary: the value, any target, and what each band means. */
function dialTable(set: DialSet) {
  const fmt = unitText(set.copy);
  const { measure, label, value, bands, target } = set.data;
  return table(`${set.copy.caption}.`, ["Mark", measure], [
    [label, fmt(value)],
    ...(target ? [[target.label, fmt(target.value)]] : []),
    ...bands.map((b) => [b.label, `${fmt(b.min)} to ${fmt(b.max)}`]),
  ]);
}

/** The value and what it is, for a gauge's tooltip. */
const reading = (set: DialSet) => `<b>${set.data.label}</b><br/>${unitText(set.copy)(set.data.value)}`;

/** One needle on a dial of coloured bands, with the value under the pivot. */
const angular: Builder = (ctx) => {
  const set = dialOf(ctx.meta.slug);
  const { data } = set;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          showValue: "1",
          valueBelowPivot: "1",
          gaugeInnerRadius: "62%",
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          majorTMColor: ctx.ink.label,
          majorTMAlpha: "40",
          tickValueDistance: "10",
          showGaugeBorder: "0",
          pivotRadius: "8",
          pivotFillColor: ctx.ink.text,
          // The first figure of the scale, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
        }),
        colorRange: { color: dialBands(ctx, data.bands) },
        dials: { dial: [{ value: str(data.value), bgColor: ctx.ink.text, baseWidth: "8", radius: "82%", toolText: reading(set) }] },
      },
    },
    table: dialTable(set),
    ...cited(set),
  };
};

/** A pointer on a horizontal track of coloured bands. */
const linear: Builder = (ctx) => {
  const set = dialOf(ctx.meta.slug);
  const { data } = set;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          valueFontBold: "1",
          pointerOnLatestValue: "1",
          gaugeRoundRadius: "5",
          ticksBelowGauge: "1",
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          minorTMNumber: "0",
          majorTMColor: ctx.ink.label,
          chartTopMargin: "16",
          // Tick values print under the track, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "30",
          showGaugeBorder: "0",
          showGaugeLabels: "0",
        }),
        colorRange: { color: dialBands(ctx, data.bands) },
        pointers: { pointer: [{ value: str(data.value), toolText: reading(set) }] },
      },
    },
    table: dialTable(set),
    ...cited(set),
  };
};

/** A tube filled to the value. */
const thermometer: Builder = (ctx) => {
  const set = dialOf(ctx.meta.slug);
  const { data } = set;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          minorTMNumber: "0",
          thmFillColor: ctx.palette[data.hue ?? 0],
          showGaugeBorder: "0",
          valueFontBold: "1",
          plotToolText: reading(set),
        }),
        value: str(data.value),
      },
    },
    table: dialTable(set),
    ...cited(set),
  };
};

/** A bar for the value and a mark for the target, over pale bands that say what each stretch of the scale means. */
const bullet: Builder = (ctx) => {
  const { meta } = ctx;
  const set = dialOf(meta.slug);
  const { data } = set;
  const fmt = unitText(set.copy);
  const vertical = meta.type === "vbullet";
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          showValue: "1",
          valueFontBold: "1",
          targetColor: ctx.ink.text,
          targetThickness: "3",
          plotFillColor: ctx.palette[data.hue ?? 0],
          plotFillPercent: vertical ? "45" : "55",
          showGaugeBorder: "0",
          chartTopMargin: "12",
          // An upright graph prints its value underneath, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: vertical ? "28" : "12",
          plotToolText: `${reading(set)}${data.target ? `<br/>${data.target.label}: ${fmt(data.target.value)}` : ""}`,
        }),
        colorRange: { color: dialBands(ctx, data.bands, 0.4) },
        value: str(data.value),
        ...(data.target ? { target: str(data.target.value) } : {}),
      },
    },
    table: dialTable(set),
    ...cited(set),
  };
};

/** A row or column of segments lit up to the value, each in the colour of the band it falls in. */
const led: Builder = (ctx) => {
  const set = dialOf(ctx.meta.slug);
  const { data } = set;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          showValue: "1",
          valueFontBold: "1",
          ledSize: "9",
          ledGap: "4",
          useSameFillColor: "0",
          useSameFillBgColor: "1",
          showGaugeBorder: "0",
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          minorTMNumber: "0",
          chartTopMargin: "12",
          // The value prints under the gauge, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
          plotToolText: reading(set),
        }),
        colorRange: { color: dialBands(ctx, data.bands) },
        value: str(data.value),
      },
    },
    table: dialTable(set),
    ...cited(set),
  };
};

/** One ring per category, each filled to its share of the same maximum. */
const radialBar: Builder = (ctx) => {
  const set = GAUGE_SHAPES["radial-bar"];
  const { rings, measure, detailHead } = set.data;
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          upperLimit: "100",
          // Thick rings on a pale track. The legend names each ring with its value: the chart's own ring labels round
          // values down to whole numbers, and a name with its value is too long to fit beside the ring.
          innerRadius: "30%",
          outerRadius: "92%",
          trackPadding: "4",
          showLabels: "0",
          showLegend: "1",
          showValues: "1",
          valueFontBold: "1",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        data: rings.map((r) => ({
          label: `${r.label}, ${fmt(r.value)}`,
          value: str(r.value),
          color: ctx.palette[r.hue],
          toolText: `<b>${r.label}</b><br/>${detailHead}: ${r.detail}<br/>${fmt(r.value)} of the day`,
        })),
      },
    },
    table: table(`${set.copy.caption}.`, [set.copy.category ?? "Ring", detailHead, measure], rings.map((r) => [r.label, r.detail, fmt(r.value)])),
    ...cited(set),
  };
};

/**
 * Spark charts print their title to the left of the plot, where one long line runs off the edge on a narrow screen. It
 * breaks in two: after a colon, or at the space nearest the middle.
 */
function sparkTitle(caption: string) {
  const colon = caption.indexOf(": ");
  const spaces = [...caption.matchAll(/ /g)].map((m) => m.index);
  const middle = spaces.reduce((best, i) => (Math.abs(i - caption.length / 2) < Math.abs(best - caption.length / 2) ? i : best), spaces[0] ?? 0);
  const at = colon > 0 ? colon + 1 : middle;
  return { caption: at > 0 ? `${caption.slice(0, at)}{br}${caption.slice(at + 1)}` : caption, captionPadding: "6" };
}

/** One value per period as a word-sized line, with the first, last, highest and lowest values marked. */
const sparkline: Builder = (ctx) => {
  const set = GAUGE_SHAPES.sparkline;
  const { labels, values, measure } = set.data;
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...sparkTitle(set.copy.caption),
          setAdaptiveYMin: "1",
          showOpenValue: "1",
          showCloseValue: "1",
          showHighLowValue: "1",
          highColor: ctx.tone.gain,
          lowColor: ctx.tone.loss,
          openColor: ctx.ink.label,
          closeColor: ctx.palette[0],
          lineColor: ctx.palette[0],
          lineThickness: "2",
          anchorRadius: "2",
        }),
        dataset: [{ data: values.map((v, i) => ({ value: str(v), toolText: `${labels[i]}: ${fmt(v)}` })) }],
      },
    },
    table: table(`${set.copy.caption}.`, [set.copy.category ?? "Period", measure], labels.map((l, i) => [l, fmt(values[i])])),
    ...cited(set),
  };
};

/** One value per period as a row of tiny columns, the highest and lowest in their own colours. */
const sparkColumn: Builder = (ctx) => {
  const set = GAUGE_SHAPES["spark-column"];
  const { labels, values, measure } = set.data;
  const fmt = unitText(set.copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...sparkTitle(set.copy.caption),
          setAdaptiveYMin: "1",
          showHighLowValue: "1",
          plotFillColor: ctx.palette[3],
          plotFillAlpha: "85",
          highColor: ctx.tone.gain,
          lowColor: ctx.tone.warn,
        }),
        dataset: [{ data: values.map((v, i) => ({ value: str(v), toolText: `${labels[i]}: ${fmt(v)}` })) }],
      },
    },
    table: table(`${set.copy.caption}.`, [set.copy.category ?? "Period", measure], labels.map((l, i) => [l, fmt(values[i])])),
    ...cited(set),
  };
};

/** One mark per contest: up for a win, down for a loss, and a small mark on the line where no contest took place. */
const winLoss: Builder = (ctx) => {
  const { mode } = ctx;
  const set = GAUGE_SHAPES["win-loss"];
  const { labels, outcomes, words } = set.data;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...sparkTitle(set.copy.caption),
          // Cambridge blue for their wins, and a deeper blue for Oxford's.
          winColor: ctx.palette[4],
          lossColor: mode === "dark" ? ctx.palette[9] : mix(ctx.palette[3], "#0b1d4a", 0.45),
          drawColor: ctx.tone.neutral,
          scoreLessColor: mode === "dark" ? "#5b647a" : "#c7cdd9",
          plotFillAlpha: "90",
          showValue: "0",
        }),
        dataset: [
          {
            data: outcomes.map((o, i) => (o ? { value: o, toolText: `${labels[i]}: ${words[o]}` } : { value: "D", scoreless: "1", toolText: `${labels[i]}: ${words.none}` })),
          },
        ],
      },
    },
    table: table(`${set.copy.caption}.`, [set.copy.category ?? "Period", "Result"], outcomes.map((o, i) => [labels[i], o ? words[o] : words.none])),
    ...cited(set),
  };
};

/** Two values on one dial: a thick needle and a thin one, each named under the pivot. */
const multiNeedle: Builder = (ctx) => {
  const set = GAUGE_SHAPES["multi-needle-gauge"];
  const { data } = set;
  const fmt = unitText(set.copy);
  const [first, second] = data.needles;
  const tip = (n: typeof first) => `<b>${n.name}</b><br/>${n.date}<br/>${fmt(n.value)}`;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: str(data.lowerLimit),
          upperLimit: str(data.upperLimit),
          showValue: "1",
          valueBelowPivot: "1",
          gaugeInnerRadius: "62%",
          majorTMNumber: ticks(data.lowerLimit, data.upperLimit),
          majorTMColor: ctx.ink.label,
          majorTMAlpha: "40",
          tickValueDistance: "10",
          showGaugeBorder: "0",
          pivotRadius: "8",
          pivotFillColor: ctx.ink.text,
          // The first figure of the scale, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
        }),
        colorRange: { color: dialBands(ctx, data.bands) },
        dials: {
          dial: [
            // Told apart by colour and width: a dial's length is set in pixels, which would not hold on every screen size.
            {
              id: "first",
              value: str(first.value),
              bgColor: ctx.palette[1],
              borderColor: ctx.palette[1],
              baseWidth: "12",
              displayValue: `Thick needle: ${first.name}, ${fmt(first.value)}`,
              toolText: tip(first),
            },
            {
              id: "second",
              value: str(second.value),
              bgColor: ctx.ink.text,
              borderColor: ctx.ink.text,
              baseWidth: "4",
              displayValue: `Thin needle: ${second.name}, ${fmt(second.value)}`,
              toolText: tip(second),
            },
          ],
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      ["Needle", "Record", "Date", data.measure],
      [
        ["Thick", first.name, first.date, fmt(first.value)],
        ["Thin", second.name, second.date, fmt(second.value)],
      ],
    ),
    ...cited(set),
  };
};

export const gaugeBuilders: Record<string, Builder> = {
  angulargauge: angular,
  hlineargauge: linear,
  thermometer,
  hbullet: bullet,
  vbullet: bullet,
  hled: led,
  vled: led,
  radialbar: radialBar,
  sparkline,
  sparkcolumn: sparkColumn,
  sparkwinloss: winLoss,
  bulb,
  cylinder,
  realtimeline: realtimeSingle,
  realtimearea: realtimeSingle,
  realtimecolumn: realtimeSingle,
  realtimestackedarea: realtimeStacked,
  realtimestackedcolumn: realtimeStacked,
  realtimelinedy: realtimeDual,
};

/** The Real-time demos, with their own data, live in `live.ts`. */
export { realtimeVariant } from "@/lib/builders/live";

export const gaugeVariants: Record<string, Builder> = {
  multineedle: multiNeedle,
};
