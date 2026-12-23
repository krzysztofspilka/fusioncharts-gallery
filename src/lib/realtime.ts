interface FeedSeries {
  start: number;
  min: number;
  max: number;
  step: number;
}

export interface FeedSpec {
  intervalMs: number;
  withLabel: boolean;
  series: FeedSeries[];
  /** A colour for each new column of a one-series chart, taken in turn from `from` on, so the chart stays colourful. */
  colors?: { list: string[]; from: number };
}

/** A FusionTime stream of price candles: each tick adds the next minute's candle as a data table row. */
export interface CandleFeedSpec {
  kind: "candles";
  intervalMs: number;
  /** Time and closing price of the last candle on the chart, "YYYY-MM-DD HH:MM" in UTC. */
  time: string;
  close: number;
  /** Largest move from one candle's open to its close. */
  step: number;
}

/** The current time for a gauge drawn as a clock: hour, minute and second dials on a 0 to 12 scale. */
export interface ClockFeedSpec {
  kind: "clock";
  intervalMs: number;
}

/** A recording played back frame by frame, then again from the start: a race, a launch or a day in time-lapse. */
export interface ReplayFeedSpec {
  kind: "replay";
  intervalMs: number;
  /** One frame per tick: the label under the new point, for charts with labels, and one value per series. */
  frames: { label?: string; values: number[] }[];
  /** The frame the first tick sends; the frames before it are already on the chart. */
  from: number;
}

/** A count that rises by one step each tick and starts again from zero at a random moment inside a window. */
interface CounterFeedSpec {
  kind: "counter";
  intervalMs: number;
  start: number;
  step: number;
  /** The count goes back to zero once it passes a random value between these two. */
  resetBetween: [number, number];
}

/** A smooth rise and fall, such as a tide or the warmth of a day. */
export interface SineFeedSpec {
  kind: "sine";
  intervalMs: number;
  mean: number;
  amplitude: number;
  /** Ticks in one whole cycle. */
  period: number;
  /** The tick the wave starts from, which sets where in the cycle it begins. */
  tick: number;
  decimals: number;
}

export type Feed = FeedSpec | CandleFeedSpec | ClockFeedSpec | ReplayFeedSpec | CounterFeedSpec | SineFeedSpec;

export const isClockFeed = (feed: Feed): feed is ClockFeedSpec => "kind" in feed && feed.kind === "clock";

type PlayedFeed = ReplayFeedSpec | CounterFeedSpec | SineFeedSpec;

/** A feed that plays values the demo sets out: a replay, a counter or a sine wave. */
export const isPlayedFeed = (feed: Feed): feed is PlayedFeed => "kind" in feed && (feed.kind === "replay" || feed.kind === "counter" || feed.kind === "sine");

/** The value a sine feed sends on one tick. */
export const sineValue = (spec: SineFeedSpec, tick: number): number =>
  Number((spec.mean + spec.amplitude * Math.sin((2 * Math.PI * tick) / spec.period)).toFixed(spec.decimals));

/** A replay frame as a feed message: its label, when it has one, and its values. */
const frameMessage = (frame: ReplayFeedSpec["frames"][number]) => `${frame.label ? `&label=${frame.label}` : ""}&value=${frame.values.join("|")}`;

/** Starts a replay, counter or sine feed. */
function startPlayed(spec: PlayedFeed, send: (message: FeedMessage) => void): () => void {
  let tick: () => string;
  if (spec.kind === "replay") {
    let frame = spec.from;
    tick = () => {
      const message = frameMessage(spec.frames[frame]);
      frame = (frame + 1) % spec.frames.length;
      return message;
    };
  } else if (spec.kind === "counter") {
    const [from, to] = spec.resetBetween;
    let value = spec.start;
    let reset = from + Math.random() * (to - from);
    tick = () => {
      value += spec.step;
      if (value > reset) {
        value = 0;
        reset = from + Math.random() * (to - from);
      }
      return `&value=${value}`;
    };
  } else {
    let at = spec.tick;
    tick = () => {
      at += 1;
      return `&value=${sineValue(spec, at)}`;
    };
  }
  const id = window.setInterval(() => send(tick()), spec.intervalMs);
  return () => window.clearInterval(id);
}

/**
 * The snippet's `nextFeed` for a replay, counter or sine feed: the same steps `startFeed` takes. `ts` adds the return
 * type TypeScript snippets declare.
 */
export function playedFeedCode(feed: PlayedFeed, ts: boolean): string {
  const head = `function nextFeed()${ts ? ": string" : ""} {`;
  if (feed.kind === "replay") {
    const labelled = feed.frames.some((f) => f.label);
    return [
      "const frames = [",
      ...feed.frames.map((f) => `  { ${labelled ? `label: ${JSON.stringify(f.label ?? "")}, ` : ""}value: "${f.values.join("|")}" },`),
      "];",
      `let frame = ${feed.from};`,
      "",
      head,
      "  const next = frames[frame];",
      "  frame = (frame + 1) % frames.length;",
      `  return ${labelled ? "`&label=${next.label}&value=${next.value}`" : "`&value=${next.value}`"};`,
      "}",
    ].join("\n");
  }
  if (feed.kind === "counter") {
    const [from, to] = feed.resetBetween;
    return [
      `const counter = { value: ${feed.start}, step: ${feed.step}, from: ${from}, to: ${to} };`,
      "let reset = counter.from + Math.random() * (counter.to - counter.from);",
      "",
      head,
      "  counter.value += counter.step;",
      "  if (counter.value > reset) {",
      "    counter.value = 0;",
      "    reset = counter.from + Math.random() * (counter.to - counter.from);",
      "  }",
      "  return `&value=${counter.value}`;",
      "}",
    ].join("\n");
  }
  return [
    `const wave = { mean: ${feed.mean}, amplitude: ${feed.amplitude}, period: ${feed.period}, tick: ${feed.tick}, decimals: ${feed.decimals} };`,
    "",
    head,
    "  wave.tick += 1;",
    "  const value = wave.mean + wave.amplitude * Math.sin((2 * Math.PI * wave.tick) / wave.period);",
    "  return `&value=${Number(value.toFixed(wave.decimals))}`;",
    "}",
  ].join("\n");
}

/** Dial values for a time in UTC, the time at the prime meridian, each on the clock face's 0 to 12 scale. */
function clockValues(date: Date): [number, number, number] {
  const s = date.getUTCSeconds();
  const m = date.getUTCMinutes() + s / 60;
  const h = (date.getUTCHours() % 12) + m / 60;
  return [Math.round(h * 100) / 100, Math.round((m / 5) * 100) / 100, s / 5];
}

/** Rows for a FusionTime data table, or a real-time chart's feed string. */
export type FeedMessage = string | (string | number)[][];

export const isCandleFeed = (feed: Feed): feed is CandleFeedSpec => "kind" in feed && feed.kind === "candles";

const MINUTE = 60_000;
const cents = (n: number) => Math.round(n * 100) / 100;
const minuteLabel = (time: number) => new Date(time).toISOString().slice(0, 16).replace("T", " ");

function startCandles(spec: CandleFeedSpec, send: (rows: (string | number)[][]) => void): () => void {
  let time = Date.parse(`${spec.time.replace(" ", "T")}:00Z`);
  let close = spec.close;
  const id = window.setInterval(() => {
    const open = close;
    close = cents(open + (Math.random() - 0.5) * 2 * spec.step);
    const high = cents(Math.max(open, close) + (Math.random() * spec.step) / 2);
    const low = cents(Math.min(open, close) - (Math.random() * spec.step) / 2);
    time += MINUTE;
    send([[minuteLabel(time), open, high, low, close]]);
  }, spec.intervalMs);
  return () => window.clearInterval(id);
}

/** A random step that bounces off the limits, so the line never runs flat along one of them. */
function nextValue(current: number, s: FeedSeries, random: number): number {
  let moved = current + (random - 0.5) * 2 * s.step;
  if (moved > s.max) moved = 2 * s.max - moved;
  if (moved < s.min) moved = 2 * s.min - moved;
  return Math.round(moved);
}

export function timeLabel(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour12: false });
}

function feedMessage(spec: FeedSpec, values: number[], date: Date, tick: number): string {
  const value = `&value=${values.join("|")}`;
  const color = spec.colors ? `&color=${spec.colors.list[(spec.colors.from + tick) % spec.colors.list.length]}` : "";
  return `${spec.withLabel ? `&label=${timeLabel(date)}` : ""}${value}${color}`;
}

export function startFeed(spec: Feed, send: (message: FeedMessage) => void): () => void {
  if (isCandleFeed(spec)) return startCandles(spec, send);
  if (isPlayedFeed(spec)) return startPlayed(spec, send);
  if (isClockFeed(spec)) {
    const tick = () => send(`&value=${clockValues(new Date()).join("|")}`);
    // The gauge attaches feedData only once it has drawn, so the first tick waits a moment instead of running at once.
    const first = window.setTimeout(tick, 300);
    const id = window.setInterval(tick, spec.intervalMs);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }
  const values = spec.series.map((s) => s.start);
  let tick = 0;
  const id = window.setInterval(() => {
    spec.series.forEach((s, i) => {
      values[i] = nextValue(values[i], s, Math.random());
    });
    send(feedMessage(spec, values, new Date(), tick++));
  }, spec.intervalMs);
  return () => window.clearInterval(id);
}
