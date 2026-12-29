import { NOVA_THEME, type ChartMode } from "@/lib/skins";
import { categories, chart, mix, num, str, surface, table, values, type Attrs, type BuildContext, type Builder, type Live } from "@/lib/builders/shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import type { RealCopy } from "@/lib/real-data/types";
import { PROJECT, type WbsRow } from "@/lib/real-data/project";
import { TIME_FINANCE } from "@/lib/real-data/time-finance";
import { XRS_FILE, XRS_START, XRS_STEP, xrsRows } from "@/lib/xrs";

const DAY = 86_400_000;
const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`);
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Britain's electricity from 2012 to 2025: the first total, the change in each source, and the new total. */
const waterfall: Builder = (ctx) => {
  const set = TIME_FINANCE.waterfall;
  const { first, steps, last } = set.data;
  const fmt = unitText(set.copy);
  const total = first.value + steps.reduce((sum, s) => sum + s.value, 0);
  let running = first.value;
  const rows = steps.map((s) => {
    running += s.value;
    return [s.label, `${s.value > 0 ? "+" : ""}${fmt(Math.round(s.value * 10) / 10)}`, fmt(Math.round(running * 10) / 10)];
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          connectorColor: ctx.ink.label,
          connectorAlpha: "40",
          plotFillAlpha: "90",
          showSumAtEnd: "0",
          labelDisplay: "auto",
          // Names print under the columns, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
        }),
        // The axis names the unit, so the figures over the columns leave it out and stay clear of each other on a phone.
        data: [
          { label: first.label, value: str(first.value), displayValue: str(first.value), color: ctx.palette[3] },
          ...steps.map((s) => ({ label: s.label, value: str(s.value), displayValue: str(s.value), color: s.value >= 0 ? ctx.tone.gain : ctx.tone.loss })),
          { label: last.label, isSum: "1", displayValue: str(Math.round(total * 10) / 10), color: ctx.palette[1] },
        ],
      },
    },
    table: table(`${set.copy.caption}: UK electricity generated in ${first.label} and ${last.label}, and the change in each source.`, ["Step", "Change", "Running total"], [
      [first.label, fmt(first.value), fmt(first.value)],
      ...rows,
      [last.label, fmt(Math.round(total * 10) / 10), fmt(Math.round(total * 10) / 10)],
    ]),
    ...cited(set),
  };
};

/** "2004-11" and the months after it, as "Nov 2004". */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabels = (first: string, count: number) => {
  const [y, m] = first.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => `${MONTHS[(m - 1 + i) % 12]} ${y + Math.floor((m - 1 + i) / 12)}`);
};

/** Yearly averages of monthly series that start in `first`, for a data summary too long to print month by month. */
function yearlyMeans(first: string, series: readonly (readonly number[])[], decimals: number[]) {
  const [y, m] = first.split("-").map(Number);
  const years = new Map<number, number[][]>();
  series[0].forEach((_, i) => {
    const year = y + Math.floor((m - 1 + i) / 12);
    if (!years.has(year)) years.set(year, series.map(() => []));
    series.forEach((s, k) => years.get(year)![k].push(s[i]));
  });
  return [...years].map(([year, lists]) => [
    String(year),
    ...lists.map((list, k) => (list.reduce((sum, v) => sum + v, 0) / list.length).toFixed(decimals[k])),
    String(lists[0].length),
  ]);
}

/** Sunspots counted by two observatories, and the euro and the yen against the dollar: both are monthly. */
const zoomLine: Builder = (ctx) => {
  const { meta } = ctx;
  if (meta.type === "zoomlinedy") {
    const set = TIME_FINANCE["zoom-line-dual-axis"];
    const { first, euro, yen } = set.data;
    return {
      config: {
        type: meta.type,
        dataSource: {
          chart: chart(ctx, {
            ...copyAttrs(set.copy),
            pYAxisName: euro.axis,
            sYAxisName: yen.axis,
            decimals: str(euro.decimals),
            sDecimals: str(yen.decimals),
            forceDecimals: "1",
            yAxisValueDecimals: "1",
            sYAxisValueDecimals: "0",
            // Both axes start above zero, so the swings fill the height, and share their grid lines.
            pYAxisMinValue: str(euro.range.min),
            pYAxisMaxValue: str(euro.range.max),
            sYAxisMinValue: str(yen.range.min),
            sYAxisMaxValue: str(yen.range.max),
            adjustDiv: "0",
            numDivLines: "4",
            lineThickness: "2",
          }),
          categories: categories(monthLabels(first, euro.values.length)),
          dataset: [
            { seriesname: euro.name, data: values(euro.values) },
            { seriesname: yen.name, parentYAxis: "S", data: values(yen.values) },
          ],
        },
      },
      table: table(
        "The euro and the yen against the US dollar: yearly averages of the monthly rates the chart draws.",
        ["Year", euro.axis, yen.axis, "Months"],
        yearlyMeans(first, [euro.values, yen.values], [euro.decimals, yen.decimals]),
      ),
      ...cited(set),
    };
  }
  const set = TIME_FINANCE["zoom-line"];
  const { first, series } = set.data;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), lineThickness: "2" }),
        categories: categories(monthLabels(first, series[0].values.length)),
        dataset: series.map((s) => ({ seriesname: s.name, data: values(s.values) })),
      },
    },
    table: table(
      "Sunspot numbers from the two observatories: yearly averages of the monthly values the chart draws.",
      ["Year", ...series.map((s) => s.name), "Months"],
      yearlyMeans(first, series.map((s) => s.values), [1, 1]),
    ),
    ...cited(set),
  };
};

/**
 * FusionTime takes its look from style objects. The nova theme gives it a background and border of its own, so the
 * background takes the card's colour and drops the border, as the gallery skin does for the other charts.
 */
export const timeChart = (mode: ChartMode) => ({
  theme: NOVA_THEME[mode],
  style: { background: { fill: surface(mode), "stroke-width": "0" } },
});

/* FusionTime demos: each one is a schema, rows and the panels that draw them. */

const DATE = { name: "Date", type: "date", format: "%Y-%m-%d" };
const PRICE_COLUMNS = ["Open", "High", "Low", "Close"];
const PRICE_VALUE = { open: "Open", high: "High", low: "Low", close: "Close" };
const usd = (n: number) => `$${n.toFixed(2)}`;

/** The dataSource every FusionTime demo shares: theme, no caption, no custom range selector. */
const timeSource = (ctx: BuildContext, chartExtra: Record<string, unknown>, rest: Record<string, unknown>) => ({
  chart: { ...timeChart(ctx.mode), ...chartExtra },
  caption: { text: "" },
  extensions: { customrangeselector: { enabled: "0" } },
  ...rest,
});

const priceRows = (ctx: BuildContext, volume: boolean) =>
  ctx.d.stock.map((s) => [s.date, s.open, s.high, s.low, s.close, ...(volume ? [s.volume] : [])]);

const priceTable = (ctx: BuildContext, caption: string, volume: boolean) =>
  table(
    caption,
    ["Date", ...PRICE_COLUMNS, ...(volume ? ["Volume"] : [])],
    ctx.d.stock
      .slice(0, 8)
      .map((s) => [s.date, usd(s.open), usd(s.high), usd(s.low), usd(s.close), ...(volume ? [s.volume.toLocaleString("en-US")] : [])]),
  );

/** Simulated: no open source publishes trading volume. */
const stockVolume: Builder = (ctx) => ({
  config: {
    type: ctx.meta.type,
    dataSource: timeSource(ctx, { multiCanvas: true }, {
      caption: { text: "Simulated daily prices and volume" },
      yaxis: [
        { plot: { type: "candlestick", value: PRICE_VALUE }, title: "Price", format: { prefix: "$" } },
        { plot: [{ type: "column", value: "Volume" }], title: "Volume" },
      ],
    }),
    timeseries: {
      schema: [DATE, ...PRICE_COLUMNS.map((name) => ({ name, type: "number" })), { name: "Volume", type: "number" }],
      rows: priceRows(ctx, true),
    },
  },
  table: priceTable(ctx, `Simulated daily prices and volume (first 8 of ${ctx.d.stock.length} trading days).`, true),
  source: "Simulated data: no open source publishes trading volume",
});

/** A FusionTime chart's title. Its source line sits under the chart. */
const timeCaption = (copy: RealCopy) => ({ caption: { text: copy.caption } });

/** Dates at an even step of days from a first date. */
const everyDays = (start: string, days: number, count: number) => Array.from({ length: count }, (_, i) => isoDate(dayOf(start) + i * days * DAY));

/** A time of day in decimal hours as a clock reads it: 5.02 is 05:01. */
const clockTime = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

/** Daylight in Tromsø every third day of 2026, from the polar night to the midnight sun and back. */
const timeSeries: Builder = (ctx) => {
  const set = TIME_FINANCE["time-series"];
  const { copy } = set;
  const { start, everyDays: step, hours } = set.data;
  const rows = everyDays(start, step, hours.length).map((date, i) => [date, hours[i]]);
  const fmt = unitText(copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, {}, {
        ...timeCaption(copy),
        yaxis: [{ plot: { value: "Daylight", type: "line" }, title: copy.yAxis, min: copy.range.min, max: copy.range.max, format: { suffix: copy.suffix } }],
      }),
      timeseries: { schema: [DATE, { name: "Daylight", type: "number" }], rows },
    },
    table: table(`Hours of daylight in Tromsø, Norway, on every third day of 2026 (${rows.length} days).`, ["Date", "Daylight"], rows.map(([date, h]) => [String(date), fmt(Number(h))])),
    ...cited(set),
  };
};

/** Sunrise to sunset in Ushuaia every day of 2026: a band whose two edges move at different speeds. */
const daylightBand: Builder = (ctx) => {
  const set = TIME_FINANCE["area-range"];
  const { copy } = set;
  const { start, everyDays: step, sunrise, sunset } = set.data;
  const rows = everyDays(start, step, sunrise.length).map((date, i) => [date, sunrise[i], sunset[i]]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, {}, {
        ...timeCaption(copy),
        yaxis: [{ plot: [{ type: "area-range", name: "Daylight", value: { low: "Sunrise", high: "Sunset" } }], title: copy.yAxis, min: copy.range.min, max: copy.range.max, format: { suffix: copy.suffix } }],
      }),
      timeseries: { schema: [DATE, { name: "Sunrise", type: "number" }, { name: "Sunset", type: "number" }], rows },
    },
    table: table(
      "Sunrise and sunset in Ushuaia, Argentina, in local time on the 1st and 15th of each month of 2026. The chart draws every day.",
      ["Date", "Sunrise", "Sunset", "Daylight"],
      rows
        .filter(([date]) => ["01", "15"].includes(String(date).slice(8)))
        .map(([date, rise, set]) => {
          const length = Math.round((Number(set) - Number(rise)) * 60);
          return [String(date), clockTime(Number(rise)), clockTime(Number(set)), `${Math.floor(length / 60)} h ${length % 60} min`];
        }),
    ),
    ...cited(set),
  };
};

/** The perigee and apogee of each lunar month in 2026, as floating columns. */
const moonSwings: Builder = (ctx) => {
  const set = TIME_FINANCE["column-range"];
  const { copy } = set;
  const { swings, lastPerigee } = set.data;
  const fmt = unitText(copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, {}, {
        ...timeCaption(copy),
        // The columns float, so the axis starts near the nearest the Moon comes rather than at zero.
        yaxis: [{ plot: [{ type: "column-range", name: "Perigee to apogee", value: { low: "Perigee", high: "Apogee" } }], title: copy.yAxis, min: copy.range.min, max: copy.range.max, format: { suffix: copy.suffix } }],
      }),
      timeseries: { schema: [DATE, { name: "Perigee", type: "number" }, { name: "Apogee", type: "number" }], rows: swings.map((s) => [...s]) },
    },
    table: table(
      "The Moon's distance from Earth in 2026: each perigee, its closest point, and the apogee after it.",
      ["Perigee date", "Perigee", "Next apogee"],
      [...swings.map(([date, low, high]) => [date, fmt(low), fmt(high)]), [lastPerigee.date, fmt(lastPerigee.distance), "In 2027"]],
    ),
    ...cited(set),
  };
};

/** The Moon's distance, lit share and declination in three panels on one time axis. */
const multiPanel: Builder = (ctx) => {
  const set = TIME_FINANCE["multi-panel-time-series"];
  const { start, everyDays: step, panels, distance, lit, declination } = set.data;
  const rows = everyDays(start, step, distance.length).map((date, i) => [date, distance[i], lit[i], declination[i]]);
  const [far, shine, height] = panels;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, { multiCanvas: true }, {
        ...timeCaption(set.copy),
        yaxis: [
          { plot: [{ value: far.name, type: "line" }], title: far.title, format: { suffix: far.suffix } },
          { plot: [{ value: shine.name, type: "area" }], title: shine.title, min: 0, max: 100, format: { suffix: shine.suffix } },
          { plot: [{ value: height.name, type: "column" }], title: height.title, format: { suffix: height.suffix } },
        ],
        // Each panel's axis names its one series, so a legend would only repeat them and take room from the panels.
        legend: { enabled: "0" },
      }),
      timeseries: { schema: [DATE, ...panels.map((p) => ({ name: p.name, type: "number" }))], rows },
    },
    table: table(
      `The Moon at midnight UTC every seventh day; the chart draws all ${rows.length} days.`,
      ["Date", far.title, shine.title, height.title],
      rows.filter((_, i) => i % 7 === 0).map(([date, km, share, dec]) => [String(date), `${num(Number(km))} km`, `${share}%`, `${dec}°`]),
    ),
    ...cited(set),
  };
};

/** Voyager 1's distance from Earth since launch, with its milestones and the day it reached one light-day. */
const events: Builder = (ctx) => {
  const set = TIME_FINANCE["time-series-with-events"];
  const { copy } = set;
  const { start, everyMonths, earth, sun, interstellar, lightDay } = set.data;
  const [y, m, d] = start.split("-").map(Number);
  const dates = earth.map((_, i) => isoDate(Date.UTC(y, m - 1 + i * everyMonths, d)));
  const rows = dates.map((date, i) => [date, earth[i]]);
  // Pins sit on the sample nearest each event; the tooltip gives the event's own date.
  const nearest = (date: string) => dates.reduce((best, x) => (Math.abs(dayOf(x) - dayOf(date)) < Math.abs(dayOf(best) - dayOf(date)) ? x : best));
  const longDate = (date: string) => new Date(dayOf(date)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const fmt = unitText(copy);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, {}, {
        ...timeCaption(copy),
        // "full" shades the period across the plot, not only on the time axis.
        xaxis: { timemarker: [{ start: interstellar.start, end: dates[dates.length - 1], label: interstellar.label, timeFormat: "%Y-%m-%d", type: "full" }] },
        yaxis: [{ plot: [{ value: "Distance from Earth", type: "line" }], title: copy.yAxis, format: { suffix: copy.suffix }, referenceline: [{ label: lightDay.label, value: lightDay.value }] }],
        datamarker: set.data.events.map((e) => ({ value: "Distance from Earth", time: nearest(e.date), identifier: e.pin, timeformat: "%Y-%m-%d", tooltext: `${e.text}, ${longDate(e.date)}` })),
      }),
      timeseries: { schema: [DATE, { name: "Distance from Earth", type: "number" }], rows },
    },
    table: table(
      "Voyager 1's distance from Earth and from the Sun each September, with the events the chart marks. The chart draws every three months.",
      ["Date", "From Earth", "From the Sun", "Event"],
      [
        ...dates.flatMap((date, i) => (i % 4 === 0 ? [[date, fmt(earth[i]), fmt(sun[i]), ""]] : [])),
        ...set.data.events.map((e) => [e.date, "", "", e.text]),
      ].sort((a, b) => a[0].localeCompare(b[0])),
    ),
    ...cited(set),
  };
};

const liveCandles: Builder = (ctx) => {
  const candles = ctx.d.intraday;
  const last = candles[candles.length - 1];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: timeSource(ctx, {}, {
        caption: { text: "Simulated one-minute candles, arriving live" },
        xaxis: { outputtimeformat: { minute: "%H:%M" } },
        yaxis: [{ plot: { type: "candlestick", value: PRICE_VALUE }, title: "Price", format: { prefix: "$" } }],
      }),
      timeseries: {
        schema: [{ name: "Time", type: "date", format: "%Y-%m-%d %H:%M" }, ...PRICE_COLUMNS.map((name) => ({ name, type: "number" }))],
        rows: candles.map((c) => [c.time, c.open, c.high, c.low, c.close]),
      },
      feed: { kind: "candles", intervalMs: 1000, time: last.time, close: last.close, step: 0.45 },
    },
    table: table(
      `Simulated one-minute candles from the opening hour (first 8 of ${candles.length}); a new candle arrives every second.`,
      ["Time", ...PRICE_COLUMNS],
      candles.slice(0, 8).map((c) => [c.time.slice(11), usd(c.open), usd(c.high), usd(c.low), usd(c.close)]),
    ),
    source: "Simulated data: no open source publishes intraday prices",
  };
};

/**
 * Swaps the whole series in once the chart has drawn its preview: two demos are too long to ship in the page, so their
 * data loads from public/data, under the site's base path.
 */
function loadRows(dataSource: Attrs, schema: unknown[], file: string, rowsOf: (response: Response) => Promise<unknown[][]>): Live {
  return {
    attach: (chart, _box, source = dataSource) => {
      let active = true;
      void (async () => {
        const [{ withBase }, { makeDataTable }] = await Promise.all([import("@/lib/base-path"), import("@/lib/fusion")]);
        const response = await fetch(withBase(file));
        if (!response.ok || !active) return;
        const data = await makeDataTable(await rowsOf(response), schema);
        if (active) chart.setJSONData?.({ ...source, data });
      })().catch(() => undefined);
      return {
        stop: () => {
          active = false;
        },
      };
    },
  };
}

/** The same loading for the Code tab: the file, read the same way, replaces the preview. */
const loadCode = (file: string, read: string[], rows: string[]) =>
  [
    "let active = true;",
    `fetch("${file}")`,
    ...read,
    "  .then((file) => {",
    "    if (!active) return;",
    ...rows.map((line) => `    ${line}`),
    "    chart.setJSONData({ ...dataSource, data: new FusionCharts.DataStore().createDataTable(rows, schema) });",
    "  });",
    "return () => {",
    "  active = false;",
    "};",
  ].join("\n");

const DAY_LENGTH = "Day length";

/** Earth's day length every day since 1962: yearly averages at first, then all 23,702 days from a file. */
const largeSeries: Builder = (ctx) => {
  const set = TIME_FINANCE["large-time-series"];
  const { copy } = set;
  const { file, firstYear, means, shortest, longest } = set.data;
  const schema = [DATE, { name: DAY_LENGTH, type: "number" }];
  const rows = means.map((v, i) => [`${firstYear + i}-07-01`, v]);
  const dataSource = timeSource(ctx, {}, {
    ...timeCaption(copy),
    yaxis: [{ plot: [{ value: DAY_LENGTH, type: "line" }], title: copy.yAxis, format: { suffix: copy.suffix }, referenceline: [{ label: "Exactly 86,400 s", value: 0 }] }],
  });
  const fmt = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(3)} ms`;
  return {
    config: {
      type: ctx.meta.type,
      dataSource,
      timeseries: { schema, rows },
      live: loadRows(dataSource, schema, file, async (response) => {
        const days = (await response.json()) as { start: string; values: number[] };
        const first = dayOf(days.start);
        return days.values.map((v, i) => [isoDate(first + i * DAY), v]);
      }),
      code: {
        before: "",
        fields: {},
        live: loadCode(
          file,
          ["  .then((response) => response.json())"],
          ["const start = Date.parse(`${file.start}T00:00:00Z`);", "const rows = Array.from(file.values, (value, i) => [new Date(start + i * 86400000).toISOString().slice(0, 10), value]);"],
        ),
      },
    },
    table: table(
      `How much longer than 86,400 seconds Earth's day was, as a yearly average. The shortest day was ${shortest.date} (${fmt(shortest.value)}) and the longest ${longest.date} (${fmt(longest.value)}).`,
      ["Year", "Average day length difference"],
      means.map((v, i) => [String(firstYear + i), fmt(v)]),
    ),
    ...cited(set),
  };
};

const FLUX = "X-ray flux";

/** A flux in µW/m² as its flare class: A, B, C, M or X and a number, such as M2.4. */
function flareClass(flux: number): string {
  const classes = [
    ["X", 100],
    ["M", 10],
    ["C", 1],
    ["B", 0.1],
    ["A", 0.01],
  ] as const;
  const [letter, base] = classes.find(([, b]) => flux >= b) ?? classes[classes.length - 1];
  return `${letter}${(flux / base).toFixed(1)}`;
}

/**
 * The Sun's X-ray flux every minute of 2024, 527,040 values. FusionTime groups them into periods that fit the screen;
 * a band from each period's lowest to its highest minute keeps the rare flares that the average line smooths away.
 */
const halfMillion: Builder = (ctx) => {
  const set = TIME_FINANCE["half-a-million-points"];
  const { copy } = set;
  const { preview, months, flare, classes, minutes, good } = set.data;
  const flux = (q: number) => Number((10 ** (q / 1000 + 6)).toPrecision(3));
  const at = (minute: number) => new Date(XRS_START + minute * XRS_STEP).toISOString().slice(0, 16).replace("T", " ");
  const schema = [{ name: "Time", type: "date" }, { name: FLUX, type: "number" }];
  const rows = preview.map(([minute, q]) => [XRS_START + minute * XRS_STEP, flux(q)]);
  const dataSource = timeSource(ctx, { paletteColors: [ctx.palette[3], ctx.palette[5]].join(",") }, {
    ...timeCaption(copy),
    xaxis: { timemarker: [{ start: flare.time, label: flare.label, timeformat: "%Y-%m-%d %H:%M" }] },
    datamarker: [{ value: FLUX, time: flare.time, timeformat: "%Y-%m-%d %H:%M", identifier: flare.class, tooltext: `${flare.label}: the strongest flare of the solar cycle so far` }],
    yaxis: [
      {
        title: copy.yAxis,
        type: "log",
        base: 10,
        format: { suffix: copy.suffix },
        referenceline: classes.map((c) => ({ label: `${c.label} class`, value: c.value })),
        plot: [
          { type: "area-range", name: "Lowest to highest", value: { high: FLUX, low: FLUX } },
          { type: "line", name: "Average", value: FLUX },
        ],
      },
    ],
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource,
      timeseries: { schema, rows },
      live: loadRows(dataSource, schema, XRS_FILE, async (response) => xrsRows(await response.arrayBuffer())),
      code: {
        before: "",
        fields: {},
        live: loadCode(
          XRS_FILE,
          [
            "  .then((response) => response.arrayBuffer())",
            "  .then((buffer) => {",
            "    const head = new Uint8Array(buffer, 0, 2);",
            "    if (head[0] !== 0x1f || head[1] !== 0x8b) return buffer;",
            '    return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();',
            "  })",
          ],
          [
            "const start = Date.UTC(2024, 0, 1);",
            "let level = 0;",
            `const rows = Array.from(new Int16Array(file), (step, i) => {`,
            `  if (step === -32768) return [start + i * ${XRS_STEP}, null];`,
            "  level += step;",
            `  return [start + i * ${XRS_STEP}, 10 ** (level / 1000 + 6)];`,
            "});",
          ],
        ),
      },
    },
    table: table(
      `The lowest and highest minute of each month of 2024, from ${good.toLocaleString("en-US")} of the year's ${minutes.toLocaleString("en-US")} minutes; the flare's official class is ${flare.class}.`,
      ["Month", "Lowest", "Highest", "Class", "Highest at (UTC)", "Minutes measured"],
      months.map((m, i) => [
        new Date(Date.UTC(2024, i, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
        `${flux(m.lowest[1])} µW/m²`,
        `${flux(m.highest[1])} µW/m²`,
        flareClass(flux(m.highest[1])),
        at(m.highest[0]),
        m.minutes.toLocaleString("en-US"),
      ]),
    ),
    ...cited(set),
  };
};

/* Gantt demos: real plans, from the Eiffel Tower to the Paris Games. */

const shortDay = (date: string) => new Date(dayOf(date)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = (date: string) => new Date(dayOf(date)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** The last day of a task, whose end date is the start of the day after it. */
const lastDay = (end: string) => isoDate(dayOf(end) - DAY);
/** Whole days from a start to an end that is the start of the day after. */
const spanDays = (start: string, end: string) => Math.round((dayOf(end) - dayOf(start)) / DAY);
/** A task's dates as the table prints them: one day, or its first and last day. */
const dates = (start: string, end: string) => (spanDays(start, end) <= 1 ? shortDay(start) : `${shortDay(start)} to ${shortDay(lastDay(end))}`);

/** The look every plan Gantt shares: grid, headers and flat bars. */
const planChart = (ctx: BuildContext, extra: Record<string, unknown> = {}) => {
  const { mode } = ctx;
  const headerBg = mode === "dark" ? "#1b1e27" : "#f1f3f8";
  const grid = mode === "dark" ? "#2a2f3c" : "#e2e6ee";
  return chart(ctx, {
    dateFormat: "yyyy-mm-dd",
    outputDateFormat: "ddds mnl yyyy",
    ganttWidthPercent: "70",
    categoryBgColor: headerBg,
    gridColor: grid,
    gridResizeBarColor: grid,
    gridResizeBarThickness: "1",
    altHGridColor: mode === "dark" ? "#ffffff" : "#0b0c10",
    altHGridAlpha: "4",
    canvasBorderAlpha: "0",
    showTaskName: "0",
    taskBarRoundRadius: "3",
    taskBarFillMix: "{light+0}",
    // Every row fits the chart. Only Scrollable Gantt turns the scroll bars on.
    useVerticalScrolling: "0",
    // Keeps the last row clear of the corner where FusionCharts prints its trial notice.
    chartBottomMargin: "26",
    ...extra,
  });
};

const headerBgOf = (ctx: BuildContext) => (ctx.mode === "dark" ? "#1b1e27" : "#f1f3f8");

type Unit = "day" | "week" | "quarter";

/**
 * The calendar above a plan from `from` up to `to`: months over days or weeks, or years over quarters. Every column
 * runs to the start of the next, as FusionCharts reads an end date as that day's start.
 */
function calendar(ctx: BuildContext, from: string, to: string, unit: Unit) {
  const bg = headerBgOf(ctx);
  const [start, end] = [dayOf(from), dayOf(to)];
  const cell = (a: number, b: number, label: string, fontColor: string) => ({ start: isoDate(Math.max(a, start)), end: isoDate(Math.min(b, end)), label, bgColor: bg, fontColor });
  const upper: ReturnType<typeof cell>[] = [];
  const lower: ReturnType<typeof cell>[] = [];
  const d = new Date(start);
  if (unit === "quarter") {
    for (let y = d.getUTCFullYear(); Date.UTC(y, 0, 1) < end; y++) {
      upper.push(cell(Date.UTC(y, 0, 1), Date.UTC(y + 1, 0, 1), String(y), ctx.ink.text));
      for (let q = 0; q < 4; q++) if (Date.UTC(y, q * 3 + 3, 1) > start && Date.UTC(y, q * 3, 1) < end) lower.push(cell(Date.UTC(y, q * 3, 1), Date.UTC(y, q * 3 + 3, 1), `Q${q + 1}`, ctx.ink.label));
    }
  } else {
    for (let m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); m < end; ) {
      const next = new Date(m);
      next.setUTCMonth(next.getUTCMonth() + 1);
      // A month with less than a week in view has no room for its name.
      const shown = (Math.min(next.getTime(), end) - Math.max(m, start)) / DAY;
      upper.push(cell(m, next.getTime(), shown < 7 ? "" : new Date(m).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }), ctx.ink.text));
      m = next.getTime();
    }
    const step = unit === "day" ? DAY : 7 * DAY;
    for (let t = start; t < end; t += step) lower.push(cell(t, t + step, unit === "day" ? String(new Date(t).getUTCDate()) : shortDay(isoDate(t)), ctx.ink.label));
  }
  return [
    { bgColor: bg, fontColor: ctx.ink.text, fontSize: "12", isBold: "1", align: "center", category: upper },
    { bgColor: bg, fontColor: ctx.ink.label, fontSize: unit === "day" ? "10" : "11", align: "center", category: lower },
  ];
}

/**
 * A label for a column aligned to the left. A Gantt has no padding for its columns, and it drops ordinary spaces around a
 * label, so non-breaking ones keep the text off both edges. Each `level` down a plan indents it further. A label too
 * long for its column loses the spaces, so a column with a set width needs room for its longest one.
 */
export const inset = (label: string, level = 0) => `${"\u00a0".repeat(2 + 4 * level)}${label}\u00a0\u00a0`;

/** How deep a numbered row sits in its plan: 0 for a phase, such as 1, and 1 for its parts, such as 1.2. */
const levelOf = (row: { wbs: string }) => row.wbs.split(".").length - 1;

const planProcesses = (ctx: BuildContext, labels: string[], header = "Task") => {
  const bg = headerBgOf(ctx);
  return {
    headerText: inset(header),
    headerBgColor: bg,
    headerFontColor: ctx.ink.text,
    headerFontSize: "12",
    headerVAlign: "middle",
    headerAlign: "left",
    bgColor: bg,
    fontColor: ctx.ink.text,
    fontSize: "12",
    align: "left",
    process: labels.map((label, i) => ({ label: inset(label), id: str(i + 1), bgColor: bg, fontColor: ctx.ink.text })),
  };
};

/** A vertical line across the plan on one day, such as today. */
const dayLine = (date: string, label: string, color: string) => ({ start: date, displayValue: label, color, thickness: "2" });

/** Building the Eiffel Tower: four phases one after the other, the day the flag went up and the opening. */
const gantt: Builder = (ctx) => {
  const set = PROJECT.gantt;
  const { from, to, tasks, milestone, opening } = set.data;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, copyAttrs(set.copy)),
        categories: calendar(ctx, from, to, "quarter"),
        processes: planProcesses(ctx, tasks.map((t) => t.phase), set.copy.category),
        tasks: { task: tasks.map((t, i) => ({ processid: str(i + 1), id: t.id, label: t.task, start: t.start, end: t.end, color: ctx.palette[i % 4] })) },
        milestones: {
          milestone: [{ date: milestone.date, taskid: milestone.task, shape: "star", numSides: "5", radius: "9", color: ctx.tone.warn, borderColor: ctx.tone.warn, toolText: milestone.label }],
        },
        trendlines: [{ line: [dayLine(opening.date, opening.label, ctx.palette[5])] }],
      },
    },
    table: table(
      `Building the Eiffel Tower, phase by phase. The flag went up on ${longDay(milestone.date)}, and the tower opened on ${longDay(opening.date)}.`,
      ["Phase", "Work", "Start", "Finish"],
      tasks.map((t) => [t.phase, t.task, longDay(t.start), longDay(lastDay(t.end))]),
    ),
    ...cited(set),
  };
};

/** Apollo 11, linked from phase to phase, with splashdown as the milestone. */
const ganttDeps: Builder = (ctx) => {
  const set = PROJECT["gantt-with-dependencies"];
  const { from, to, tasks, links, milestone } = set.data;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, copyAttrs(set.copy)),
        categories: calendar(ctx, from, to, "day"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        tasks: { task: tasks.map((t, i) => ({ processid: str(i + 1), id: t.id, label: t.task, start: t.start, end: t.end, color: ctx.palette[i % 4] })) },
        connectors: [{ connector: links.map(([from, to]) => ({ fromtaskid: from, totaskid: to, color: ctx.ink.label, thickness: "2" })) }],
        milestones: {
          milestone: [{ date: milestone.date, taskid: milestone.task, shape: "star", numSides: "5", radius: "9", color: ctx.tone.warn, borderColor: ctx.tone.warn, toolText: milestone.label }],
        },
      },
    },
    table: table(
      "Apollo 11's phases in UTC days: each one starts when the one before it ends.",
      ["Phase", "Days", "Waits for"],
      tasks.map((t, i) => [t.task, dates(t.start, t.end), i ? tasks[i - 1].task : "None"]),
    ),
    ...cited(set),
  };
};

/** Ingenuity's plan on 5 April 2021, with bars to drag to where the tests and the flight really went. */
const ganttDrag: Builder = (ctx) => {
  const set = PROJECT["draggable-gantt"];
  const { from, to, tasks, planAsOf } = set.data;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), subCaption: "Drag a bar to reschedule it", allowDrag: "1", ganttWidthPercent: "60" }),
        categories: calendar(ctx, from, to, "day"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        tasks: { task: tasks.map((t, i) => ({ processid: str(i + 1), id: t.id, label: t.task, start: t.start, end: t.end, color: ctx.palette[i % 4] })) },
      },
    },
    table: table(
      `Ingenuity's first steps on Mars as planned on ${longDay(planAsOf)}, and what happened.`,
      ["Step", "Planned", "What happened"],
      tasks.map((t) => [t.task, dates(t.start, t.end), t.actual || "As planned"]),
    ),
    ...cited(set),
  };
};

/** The unfinished part of a bar: a quiet neutral, where FusionCharts would draw it red. */
const slackOf = (ctx: BuildContext) => mix(surface(ctx.mode), ctx.ink.subtext, ctx.mode === "dark" ? 0.32 : 0.28);

/** Aligning Webb's mirrors: seven steps, each filled by how much was done on 24 March 2022. */
const ganttProgress: Builder = (ctx) => {
  const set = PROJECT["gantt-with-progress"];
  const { from, to, tasks, asOf } = set.data;
  const status = (done: number) => (done >= 100 ? "Done" : done <= 0 ? "Not started" : `${done}% done`);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), showPercentLabel: "1", slackFillColor: slackOf(ctx), ganttWidthPercent: "64" }),
        categories: calendar(ctx, from, to, "week"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        tasks: {
          // The bars sit low in their rows, which leaves room above them for the percentages.
          task: tasks.map((t, i) => ({ processid: str(i + 1), id: t.id, label: t.task, start: t.start, end: t.end, color: ctx.palette[i % 7], percentcomplete: str(t.done), height: "36%", topPadding: "56%" })),
        },
        trendlines: [{ line: [dayLine(asOf, shortDay(asOf), ctx.tone.loss)] }],
      },
    },
    table: table(
      `The seven steps of aligning Webb's mirrors, and how far each had got on ${longDay(asOf)}.`,
      ["Step", "Days", "Done"],
      tasks.map((t) => [t.task, dates(t.start, t.end), status(t.done)]),
    ),
    ...cited(set),
  };
};

/** The Tour de France 2025: a bar for each stage, in rows by type, the rest days shaded and a line for today. */
const ganttCalendar: Builder = (ctx) => {
  const { mode } = ctx;
  const set = PROJECT["gantt-with-non-working-days"];
  const { from, to, rows, stages, daysOff, today } = set.data;
  const off = mix(surface(mode), ctx.ink.subtext, mode === "dark" ? 0.25 : 0.14);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, copyAttrs(set.copy)),
        categories: calendar(ctx, from, to, "day"),
        processes: planProcesses(ctx, rows, set.copy.category),
        tasks: {
          task: stages.map((s, i) => {
            const row = rows.indexOf(s.row);
            return { processid: str(row + 1), id: `s${i + 1}`, label: `Stage ${i + 1}, ${s.route}`, start: s.date, end: isoDate(dayOf(s.date) + DAY), color: ctx.palette[row] };
          }),
        },
        trendlines: [
          {
            line: [
              // Rest days shaded across every row; each zone covers its day from start to end.
              // A zero-width label: the legend names the shading, and FusionCharts would otherwise print the zone's date.
              ...daysOff.map((d) => ({ start: d.date, end: isoDate(dayOf(d.date) + DAY), isTrendZone: "1", color: off, alpha: "100", displayValue: "\u200b" })),
              dayLine(today.date, today.label, ctx.tone.loss),
            ],
          },
        ],
        legend: { item: [...rows.map((label, i) => ({ label, color: ctx.palette[i] })), { label: "Rest day", color: off }] },
      },
    },
    table: table(
      "The 21 stages of the 2025 Tour de France and its two rest days.",
      ["Day", "Stage", "Type", "Route"],
      [
        ...stages.map((s, i) => [s.date, String(i + 1), s.row, s.route]),
        ...daysOff.map((d) => [d.date, "", "Rest day", d.label.replace("Rest day, ", "")]),
      ].sort((a, b) => a[0].localeCompare(b[0])),
    ),
    ...cited(set),
  };
};

/** Webb unfolding: NASA's plan before launch as a thin bar, what happened as a full one. */
const ganttBaseline: Builder = (ctx) => {
  const { mode } = ctx;
  const set = PROJECT["gantt-with-baseline"];
  const { from, to, tasks, launch } = set.data;
  const planned = mix(surface(mode), ctx.ink.subtext, mode === "dark" ? 0.5 : 0.38);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), showLegend: "1" }),
        categories: calendar(ctx, from, to, "day"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        tasks: {
          task: tasks.flatMap((t, i) => [
            // The plan: a thin bar at the top of the row.
            { processid: str(i + 1), id: `${t.id}-plan`, label: `${t.task}, planned`, start: t.planStart, end: t.planEnd, color: planned, height: "22%", topPadding: "16%" },
            // What happened: a full bar below it.
            { processid: str(i + 1), id: t.id, label: `${t.task}, actual`, start: t.start, end: t.end, color: ctx.palette[i % 5], height: "38%", topPadding: "46%" },
          ]),
        },
        trendlines: [{ line: [dayLine(launch, "Launch", ctx.palette[3])] }],
        legend: { item: [{ label: "Plan before launch", color: planned }, { label: "Actual", color: ctx.palette[0] }] },
      },
    },
    table: table(
      "Webb's deployment steps: NASA's plan before launch and the actual days, and how many days later each one finished.",
      ["Deployment", "Plan", "Actual", "Finished later by"],
      tasks.map((t) => {
        const late = spanDays(t.planEnd, t.end);
        return [t.task, dates(t.planStart, t.planEnd), dates(t.start, t.end), late === 1 ? "1 day" : `${late} days`];
      }),
    ),
    ...cited(set),
  };
};

/** Hubble's last servicing mission, with who did each task, how long the spacewalks took and their status beside the bars. */
const ganttTable: Builder = (ctx) => {
  const set = PROJECT["gantt-with-task-table"];
  const { from, to, tasks } = set.data;
  const bg = headerBgOf(ctx);
  const column = (headerText: string, labels: string[]) => ({
    headerText: inset(headerText),
    headerBgColor: bg,
    headerFontColor: ctx.ink.text,
    headerFontSize: "12",
    headerVAlign: "middle",
    headerAlign: "left",
    bgColor: bg,
    fontColor: ctx.ink.label,
    fontSize: "12",
    align: "left",
    text: labels.map((label) => ({ label: inset(label) })),
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), ganttWidthPercent: "40" }),
        categories: calendar(ctx, from, to, "day"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        datatable: {
          headerBgColor: bg,
          bgColor: bg,
          datacolumn: [column("Owner", tasks.map((t) => t.owner)), column("Length", tasks.map((t) => t.length || "–"))],
        },
        tasks: { task: tasks.map((t, i) => ({ processid: str(i + 1), id: t.id, label: t.task, start: t.start, end: t.end, color: ctx.palette[i % 9] })) },
      },
    },
    table: table(
      "Hubble's last servicing mission, STS-125, task by task, with each spacewalk's length in hours and minutes.",
      ["Task", "Owner", "Day", "Length"],
      tasks.map((t) => [t.task, t.owner, longDay(t.start), t.length || "–"]),
    ),
    ...cited(set),
  };
};

/** Artemis II, colored by the kind of work. The red line is the critical path, and the readiness review beside it has days to spare. */
const ganttCritical: Builder = (ctx) => {
  const { mode } = ctx;
  const set = PROJECT["gantt-with-critical-path"];
  const { from, to, tasks, links } = set.data;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const kinds: Record<(typeof tasks)[number]["kind"], { label: string; color: string }> = {
    pad: { label: "Pad work", color: ctx.palette[3] },
    test: { label: "Fuel test", color: ctx.palette[2] },
    repair: { label: "Repair", color: ctx.palette[1] },
    flight: { label: "Flight", color: ctx.palette[0] },
    review: { label: "Review", color: mix(surface(mode), ctx.ink.subtext, mode === "dark" ? 0.62 : 0.5) },
  };
  const slack = mix(surface(mode), ctx.ink.subtext, mode === "dark" ? 0.25 : 0.16);
  const isDay = (t: (typeof tasks)[number]) => spanDays(t.start, t.end) === 1;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), showLegend: "1" }),
        categories: calendar(ctx, from, to, "week"),
        processes: planProcesses(ctx, tasks.map((t) => t.task), set.copy.category),
        tasks: {
          task: tasks.flatMap((t, i) => [
            { processid: str(i + 1), id: t.id, label: t.critical ? `${t.task}, on the critical path` : `${t.task}, has slack`, start: t.start, end: t.end, color: isDay(t) ? ctx.tone.warn : kinds[t.kind].color },
            // Slack: how far the task could slip before it held up the rocket, and so the launch.
            ...(t.latestEnd ? [{ processid: str(i + 1), id: `${t.id}-slack`, label: `${t.task}, slack until ${longDay(t.latestEnd)}`, start: t.end, end: t.latestEnd, color: slack, height: "30%", topPadding: "35%" }] : []),
          ]),
        },
        connectors: [
          {
            connector: links.map(([from, to]) => {
              const critical = Boolean(byId.get(from)?.critical && byId.get(to)?.critical);
              return { fromtaskid: from, totaskid: to, color: critical ? ctx.tone.loss : ctx.ink.label, thickness: critical ? "2.5" : "1.5" };
            }),
          },
        ],
        milestones: {
          milestone: tasks
            .filter(isDay)
            .map((t) => ({ date: t.start, taskid: t.id, shape: "star", numSides: "5", radius: "9", color: ctx.tone.warn, borderColor: ctx.tone.warn, toolText: `${t.task}, ${longDay(t.start)}` })),
        },
        legend: { item: [{ label: "Critical path", color: ctx.tone.loss }, ...Object.values(kinds), { label: "Slack", color: slack }] },
      },
    },
    table: table(
      "Artemis II in 2026. Steps on the critical path had no slack: a day lost there moved the launch.",
      ["Step", "Start", "Finish", "Critical path", "Slack"],
      tasks.map((t) => [t.task, longDay(t.start), longDay(lastDay(t.end)), t.critical ? "Yes" : "No", t.latestEnd ? `${spanDays(t.end, t.latestEnd)} days` : "None"]),
    ),
    ...cited(set),
  };
};

/* Artemis I as a numbered work breakdown with a full table, and the same plan as a schedule of phases. */

type PlanRow = { wbs: string; task: string; owner: string; kind: "summary" | "task" | "milestone"; phase: number; start: string; end: string; days: number; done: number };

/**
 * Dates, length and progress for every row of a numbered plan. Progress follows today: tasks that ended are done,
 * tasks not started are at zero, and the rest are done in proportion to the days gone.
 */
function wbsRows(plan: readonly WbsRow[], todayDate: string): PlanRow[] {
  const today = dayOf(todayDate);
  const leaves: PlanRow[] = plan
    .filter((r) => r.wbs.includes("."))
    .map((r) => {
      const phase = Number(r.wbs.split(".")[0]) - 1;
      if (r.milestone) return { wbs: r.wbs, task: r.task, owner: r.owner, kind: "milestone", phase, start: r.milestone, end: r.milestone, days: 0, done: dayOf(r.milestone) <= today ? 100 : 0 };
      const start = r.start ?? todayDate;
      const days = r.days ?? 1;
      const end = isoDate(dayOf(start) + (days - 1) * DAY);
      const gone = Math.min(days, Math.max(0, Math.round((today - dayOf(start)) / DAY)));
      return { wbs: r.wbs, task: r.task, owner: r.owner, kind: "task", phase, start, end, days, done: Math.round((100 * gone) / days) };
    });
  return plan.map((r) => {
    const leaf = leaves.find((l) => l.wbs === r.wbs);
    if (leaf) return leaf;
    const kids = leaves.filter((l) => l.wbs.startsWith(`${r.wbs}.`));
    const start = kids.map((k) => k.start).sort()[0];
    const end = kids.map((k) => k.end).sort().slice(-1)[0];
    const work = kids.filter((k) => k.kind === "task");
    const total = work.reduce((sum, k) => sum + k.days, 0);
    const done = Math.round(work.reduce((sum, k) => sum + k.days * k.done, 0) / total);
    return { wbs: r.wbs, task: r.task, owner: r.owner, kind: "summary", phase: Number(r.wbs) - 1, start, end, days: spanDays(start, end) + 1, done };
  });
}

/**
 * Bars for the plan: a thin dark bar over each phase, a bar with its done share filled for each task, and an
 * invisible one-day task under each milestone, which carries the diamond and the links.
 */
function wbsTasks(ctx: BuildContext, rows: PlanRow[]) {
  const phase = (i: number) => ctx.palette[i];
  const summary = (i: number) => mix(phase(i), ctx.ink.text, ctx.mode === "dark" ? 0.25 : 0.35);
  const tint = (i: number) => mix(surface(ctx.mode), phase(i), ctx.mode === "dark" ? 0.38 : 0.3);
  return {
    task: rows.map((r, i) => {
      const base = { processid: str(i + 1), id: `w${r.wbs}`, start: r.start, end: isoDate(dayOf(r.end) + DAY) };
      if (r.kind === "summary") return { ...base, label: `${r.task}, ${shortDay(r.start)} to ${shortDay(r.end)}, ${r.done}% done`, color: summary(r.phase), height: "26%", topPadding: "37%" };
      if (r.kind === "milestone") return { ...base, label: `${r.task}, ${shortDay(r.start)}`, color: phase(r.phase), alpha: "0", showLabel: "0" };
      // The part still to do: a pale tint of the phase colour, so tasks keep their colour before they start.
      return { ...base, label: `${r.task}, ${r.done}% done`, color: phase(r.phase), percentComplete: str(r.done), slackFillColor: tint(r.phase) };
    }),
  };
}

const wbsMilestones = (ctx: BuildContext, rows: PlanRow[]) => ({
  milestone: rows
    .filter((r) => r.kind === "milestone")
    .map((r) => ({ date: r.start, taskid: `w${r.wbs}`, shape: "polygon", numSides: "4", radius: "9", color: ctx.palette[r.phase], borderColor: surface(ctx.mode), borderThickness: "2", toolText: `<b>${r.task}</b><br/>${shortDay(r.start)}` })),
});

const ganttWbs: Builder = (ctx) => {
  const set = PROJECT["gantt-with-work-breakdown"];
  const { plan, from, to, today } = set.data;
  const rows = wbsRows(plan, today.date);
  const bg = headerBgOf(ctx);
  const column = (headerText: string, width: string, labels: string[], level: (row: PlanRow) => number = () => 0) => ({
    headerText: inset(headerText),
    width,
    headerBgColor: bg,
    headerFontColor: ctx.ink.text,
    headerFontSize: "13",
    headerIsBold: "1",
    headerVAlign: "middle",
    headerAlign: "left",
    bgColor: bg,
    fontColor: ctx.ink.label,
    fontSize: "13",
    align: "left",
    text: labels.map((label, i) => ({ label: inset(label, level(rows[i])), ...(rows[i].kind === "summary" ? { isBold: "1", fontColor: ctx.ink.text } : {}) })),
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), outputDateFormat: "ddds mnl", ganttWidthPercent: "34", forceGanttWidthPercent: "1", slackFillColor: slackOf(ctx) }),
        categories: calendar(ctx, from, to, "week"),
        processes: {
          ...planProcesses(ctx, rows.map((r) => r.wbs), set.copy.category),
          width: "46",
          headerFontSize: "13",
          fontSize: "13",
          process: rows.map((r, i) => ({ label: inset(r.wbs), id: str(i + 1), bgColor: bg, fontColor: ctx.ink.text, ...(r.kind === "summary" ? { isBold: "1" } : {}) })),
        },
        datatable: {
          headerBgColor: bg,
          bgColor: bg,
          datacolumn: [
            column("Task", "186", rows.map((r) => r.task), levelOf),
            column("Start", "56", rows.map((r) => shortDay(r.start))),
            column("End", "56", rows.map((r) => shortDay(r.end))),
            column("Days", "44", rows.map((r) => (r.kind === "milestone" ? "0" : str(r.days)))),
            column("Done", "52", rows.map((r) => `${r.done}%`)),
            column("Owner", "136", rows.map((r) => r.owner)),
          ],
        },
        tasks: wbsTasks(ctx, rows),
        milestones: wbsMilestones(ctx, rows),
        trendlines: [{ line: [dayLine(today.date, `Today: ${today.label.charAt(0).toLowerCase()}${today.label.slice(1)}`, ctx.tone.loss)] }],
      },
    },
    table: table(
      `Artemis I as a work breakdown: phases, their tasks and milestones, with progress on ${longDay(today.date)}.`,
      ["WBS", "Task", "Start", "End", "Days", "Done", "Owner"],
      rows.map((r) => [r.wbs, r.task, r.start, r.end, str(r.days), `${r.done}%`, r.owner]),
    ),
    ...cited(set),
  };
};

const ganttSummary: Builder = (ctx) => {
  const set = PROJECT["gantt-with-summary-tasks"];
  const { plan, links, from, to, today } = set.data;
  const rows = wbsRows(plan, today.date);
  const bg = headerBgOf(ctx);
  const phases = rows.filter((r) => r.kind === "summary");
  const waitsFor = (wbs: string) => links.filter(([, to]) => to === wbs).map(([from]) => rows.find((r) => r.wbs === from)?.task ?? from);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, { ...copyAttrs(set.copy), outputDateFormat: "ddds mnl", ganttWidthPercent: "68", slackFillColor: slackOf(ctx), showLegend: "1" }),
        categories: calendar(ctx, from, to, "week"),
        processes: {
          ...planProcesses(ctx, rows.map((r) => `${r.wbs} ${r.task}`), set.copy.category),
          headerFontSize: "13",
          fontSize: "13",
          process: rows.map((r, i) => ({ label: inset(`${r.wbs} ${r.task}`, levelOf(r)), id: str(i + 1), bgColor: bg, fontColor: ctx.ink.text, ...(r.kind === "summary" ? { isBold: "1" } : {}) })),
        },
        tasks: wbsTasks(ctx, rows),
        milestones: wbsMilestones(ctx, rows),
        connectors: [{ connector: links.map(([from, to]) => ({ fromtaskid: `w${from}`, totaskid: `w${to}`, color: ctx.ink.label, thickness: "1.5" })) }],
        trendlines: [{ line: [dayLine(today.date, `Today: ${today.label.charAt(0).toLowerCase()}${today.label.slice(1)}`, ctx.tone.loss)] }],
        legend: { item: phases.map((p) => ({ label: p.task, color: ctx.palette[p.phase] })) },
      },
    },
    table: table(
      `Artemis I on ${longDay(today.date)}: each phase and task with its progress, and what it waits for.`,
      ["WBS", "Task", "Start", "End", "Done", "Waits for"],
      rows.map((r) => [r.wbs, r.task, r.start, r.end, `${r.done}%`, waitsFor(r.wbs).join(", ") || "None"]),
    ),
    ...cited(set),
  };
};

/** The Paris 2024 Games, sport by sport: more rows and days than fit at once, so the chart scrolls both ways. */
const ganttScroll: Builder = (ctx) => {
  const set = PROJECT["scrollable-gantt"];
  const { from, to, streams, sports, markers } = set.data;
  const tasks = sports.map((s) => ({ ...s, end: isoDate(dayOf(s.start) + s.days * DAY) }));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: planChart(ctx, {
          ...copyAttrs(set.copy),
          subCaption: "Scroll to see more, or drag a bar",
          outputDateFormat: "ddds mnl",
          // Twelve days in view, scroll bars for the rest of the Games and for the rows below.
          ganttPaneDuration: "12",
          ganttPaneDurationUnit: "d",
          useVerticalScrolling: "1",
          allowDrag: "1",
          ganttWidthPercent: "76",
          showLegend: "1",
        }),
        categories: calendar(ctx, from, to, "day"),
        processes: { ...planProcesses(ctx, tasks.map((t) => t.task), set.copy.category), headerFontSize: "13", fontSize: "13" },
        tasks: {
          task: tasks.map((t, i) => ({ processid: str(i + 1), id: `s${i + 1}`, label: `${t.task}, ${streams[t.stream].toLowerCase()}`, start: t.start, end: t.end, color: ctx.palette[t.stream] })),
        },
        trendlines: [{ line: markers.map((m) => dayLine(m.date, m.label, ctx.tone.loss)) }],
        legend: { item: streams.map((label, i) => ({ label, color: ctx.palette[i] })) },
      },
    },
    table: table(
      "The Paris 2024 Olympic Games: each sport's first and last day of competition.",
      ["Sport", "Group", "Days", "First day", "Last day"],
      tasks.map((t) => [t.task, streams[t.stream], str(t.days), longDay(t.start), longDay(lastDay(t.end))]),
    ),
    ...cited(set),
  };
};

export const timeVariants: Record<string, Builder> = {
  stockvolume: stockVolume,
  arearange: daylightBand,
  multipanel: multiPanel,
  events,
  columnrange: moonSwings,
  ganttprogress: ganttProgress,
  ganttdeps: ganttDeps,
  ganttdrag: ganttDrag,
  livecandles: liveCandles,
  large: largeSeries,
  "half-million": halfMillion,
  ganttcalendar: ganttCalendar,
  ganttbaseline: ganttBaseline,
  gantttable: ganttTable,
  ganttcritical: ganttCritical,
  ganttwbs: ganttWbs,
  ganttsummary: ganttSummary,
  ganttscroll: ganttScroll,
};

export const timeBuilders: Record<string, Builder> = {
  waterfall2d: waterfall,
  zoomline: zoomLine,
  zoomlinedy: zoomLine,
  timeseries: timeSeries,
  gantt,
};
