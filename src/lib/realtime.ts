import { subscribeTick } from "@/components/dashboards/kit/clock";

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

/** The next message of a replay, counter or sine feed, one per tick. */
function playedTicks(spec: PlayedFeed): () => string {
  if (spec.kind === "replay") {
    let frame = spec.from;
    return () => {
      const message = frameMessage(spec.frames[frame]);
      frame = (frame + 1) % spec.frames.length;
      return message;
    };
  }
  if (spec.kind === "counter") {
    const [from, to] = spec.resetBetween;
    let value = spec.start;
    let reset = from + Math.random() * (to - from);
    return () => {
      value += spec.step;
      if (value > reset) {
        value = 0;
        reset = from + Math.random() * (to - from);
      }
      return `&value=${value}`;
    };
  }
  let at = spec.tick;
  return () => {
    at += 1;
    return `&value=${sineValue(spec, at)}`;
  };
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

/** The next minute's candle, one per tick, as a data table row. */
function candleTicks(spec: CandleFeedSpec): () => (string | number)[][] {
  let time = Date.parse(`${spec.time.replace(" ", "T")}:00Z`);
  let close = spec.close;
  return () => {
    const open = close;
    close = cents(open + (Math.random() - 0.5) * 2 * spec.step);
    const high = cents(Math.max(open, close) + (Math.random() * spec.step) / 2);
    const low = cents(Math.min(open, close) - (Math.random() * spec.step) / 2);
    time += MINUTE;
    return [[minuteLabel(time), open, high, low, close]];
  };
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

/** The next message of a feed, one per tick. */
function ticks(spec: Feed): () => FeedMessage {
  if (isCandleFeed(spec)) return candleTicks(spec);
  if (isPlayedFeed(spec)) return playedTicks(spec);
  if (isClockFeed(spec)) return () => `&value=${clockValues(new Date()).join("|")}`;
  const values = spec.series.map((s) => s.start);
  let tick = 0;
  return () => {
    spec.series.forEach((s, i) => {
      values[i] = nextValue(values[i], s, Math.random());
    });
    return feedMessage(spec, values, new Date(), tick++);
  };
}

/** True when the reader asks the system for less motion. A feed then starts paused, on its first frame. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface FeedOptions {
  /** Starts paused: the chart holds its first frame until `setPaused(false)`. */
  paused?: boolean;
  /** The chart's box, which may join the page a moment after the chart starts to draw. The feed waits while it is off screen. */
  box?: () => Element | null;
}

/** A running feed. */
export interface FeedControl {
  stop: () => void;
  /** Pauses or resumes the feed, as the chart's Pause and Play button asks. */
  setPaused: (paused: boolean) => void;
}

/**
 * Sends a feed's messages to a chart, one every `intervalMs`, while the reader lets it play, the tab is in view and the
 * chart is on screen. The page's one clock drives every feed, and stops while the tab is hidden; after any pause the
 * feed carries on one interval later rather than catching up.
 */
export function startFeed(spec: Feed, send: (message: FeedMessage) => void, options: FeedOptions = {}): FeedControl {
  const next = ticks(spec);
  const tick = () => send(next());
  let paused = options.paused ?? false;
  let onScreen = true;
  let stopped = false;
  let unsubscribe: (() => void) | null = null;
  let observer: IntersectionObserver | null = null;
  const sync = () => {
    const run = !stopped && !paused && onScreen;
    if (run && !unsubscribe) unsubscribe = subscribeTick(spec.intervalMs, tick);
    if (!run && unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
  };
  // A clock shows the time now even while paused. The gauge attaches feedData only once it has drawn, so this waits a moment.
  const first = isClockFeed(spec) ? setTimeout(tick, 300) : undefined;
  queueMicrotask(() => {
    const box = options.box?.();
    if (stopped || !box || typeof IntersectionObserver === "undefined") return;
    observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(box);
  });
  sync();
  return {
    stop: () => {
      stopped = true;
      clearTimeout(first);
      observer?.disconnect();
      sync();
    },
    setPaused: (next) => {
      paused = next;
      sync();
    },
  };
}
