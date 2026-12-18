import { rng } from "@/lib/data";
import {
  BASE_COUNTRIES,
  BASE_PLATFORMS,
  BASE_POSTS,
  BRANDS,
  CARE_RATE,
  CARE_TARGET,
  COUNTRIES,
  EMOTION_BASE,
  HANDLE_A,
  HANDLE_B,
  KINDS,
  ORGANIC,
  PLATFORMS,
  STATEMENT_MIX,
  STATEMENT_POSTS,
  TOPIC_SHARE,
  TOPICS,
  type KindId,
  type Mix,
  type PostTemplate,
  type Tone,
} from "@/components/dashboards/SocialMonitoring.data";

/**
 * Social listening model for Hearthound. One tick is one simulated minute.
 *
 * Mentions come from a baseline that follows the time of day, plus spikes. Each spike has
 * its own topics, platforms, countries and sentiment, and grows, holds and decays. A sample
 * stores the sources behind each minute, so any filter (topic, platform, country) can be
 * worked out exactly afterwards. Pure functions only: draws are seeded from the seed and minute.
 */

export const TICK_MS = 1000;
export const LIVE_WINDOW = 30;
const HISTORY = 120;
export const BUCKET = 15;
const DAY_BUCKETS = 96;
export const BASE_RESPONDERS = 6;
const EXTRA_RESPONDERS = 4;
export const SCENARIO_MINUTES = 90;
const STATEMENT_AT = 24;
const START = 10 * 60 + 40;
const TRIAGE = 2;
const PER_RESPONDER = 0.8;
const REACH_PER_MENTION = 70;
const STATEMENT_HALF_LIFE = 0.42;
const STATEMENT_REPLIES = 0.4;
const BULK_REPLY = 0.4;
const QUEUE_CAP = 600;
const ALERTS = 30;
const DETECTIONS = 8;
const AUTHORS = 500;
const OWNED_AT = Array.from({ length: 22 }, (_, i) => 360 + i * 45);

export type Status = "normal" | "watch" | "critical";
type Phase = "building" | "peak" | "easing" | "over";

export interface Marker {
  text: string;
  tone: Tone;
  quiet?: boolean;
}

/** One spike's share of a minute: its count, how far it has spread across platforms and how far the statement has turned it. */
interface Part {
  id: number;
  k: KindId;
  n: number;
  spread: number;
  stmt: number;
}

export interface Sample {
  t: number;
  label: string;
  expected: number;
  lo: number;
  hi: number;
  base: number;
  tilt: number;
  parts: Part[];
  platforms: number[];
  sent: Mix;
  total: number;
  rivals: number[];
  net: number;
  sov: number;
  anomaly: number;
  reach: number;
  frt: number | null;
  cases: number;
  status: Status;
  marker: Marker | null;
}

interface Bucket {
  t: number;
  label: string;
  platforms: number[];
  total: number;
  expected: number;
  sent: Mix;
  reach: number;
  marker: Marker | null;
}

export interface Spike {
  id: number;
  kind: KindId;
  start: number;
  amp: number;
  level: number;
  peak: number;
  phase: Phase;
  holdEnd: number;
  statementAt: number | null;
  saved: number | null;
  bulk: number;
}

interface Detection {
  id: number;
  start: number;
  spikeId: number | null;
  cause: string;
  tone: Tone;
  expected: number;
  peak: number;
  peakAt: number;
  mentions: number;
  negative: number;
  end: number | null;
  quiet: number;
}

interface QueueItem {
  id: number;
  at: number;
  topic: number;
}

interface Answer {
  t: number;
  wait: number;
  ch: number;
}

interface Crisis {
  id: number;
  openedAt: number;
  spikeId: number | null;
  paused: boolean;
  closedAt: number | null;
  calm: number;
}

interface AlertItem {
  id: number;
  t: number;
  status: Status;
  title: string;
  detail: string;
  spikeId: number | null;
}

interface Owned {
  /** Minute of day each post went out. */
  published: number[];
  held: number;
  totals: [number, number, number, number];
}

export interface Author {
  handle: string;
  platform: number;
  followers: number;
  engagement: number;
  rate: number;
  mix: Mix;
  amplifier: boolean;
}

interface Script {
  start: number;
  rumourId: number;
}

export interface SocialState {
  seed: number;
  t: number;
  samples: Sample[];
  buckets: Bucket[];
  spikes: Spike[];
  detections: Detection[];
  queues: QueueItem[][];
  answered: Answer[];
  credit: number;
  responders: number;
  crisis: Crisis | null;
  closed: Crisis[];
  owned: Owned;
  authorCount: number[];
  authorNeg: number[];
  alerts: AlertItem[];
  pending: Marker | null;
  nextOrganic: number;
  script: Script | null;
  nextId: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function noise(seed: number, t: number): () => number {
  return rng((seed * 100003 + t * 7919 + 17) >>> 0);
}

function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()), -3, 3);
}

function pick<T>(r: () => number, list: readonly T[]): T {
  return list[Math.floor(r() * list.length) % list.length];
}

function weighted(r: () => number, weights: number[]): number {
  let x = r() * sum(weights);
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x <= 0) return i;
  }
  return weights.length - 1;
}

export const minuteOfDay = (t: number) => (((START + t) % 1440) + 1440) % 1440;

export function clockLabel(t: number): string {
  const m = minuteOfDay(t);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** How busy a minute of the day is, from 0.36 before dawn to 1.2 in the evening. */
function dayShape(t: number): number {
  return 0.78 - 0.42 * Math.cos((2 * Math.PI * (minuteOfDay(t) - 240)) / 1440);
}

export const expectedAt = (t: number) => BRANDS[0].base * dayShape(t);

function handleOf(r: () => number): string {
  const n = r();
  return `@${pick(r, HANDLE_A)}${n < 0.3 ? "_" : ""}${pick(r, HANDLE_B)}${n > 0.75 ? Math.floor(10 + r() * 89) : ""}`;
}

const halfLifeOf = (s: Spike) => KINDS[s.kind].halfLife * (s.statementAt !== null ? STATEMENT_HALF_LIFE : 1);

const lerp = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);

function platformsOf(k: KindId, spread: number): number[] {
  const kind = KINDS[k];
  return lerp(kind.start, kind.spread, spread);
}

function mixOf(k: KindId, stmt: number): Mix {
  return lerp(KINDS[k].mix, STATEMENT_MIX, stmt) as Mix;
}

/* Spikes. */

function advance(sp: Spike, t: number): Spike {
  if (sp.phase === "over") return sp;
  const kind = KINDS[sp.kind];
  const s = { ...sp };
  if (s.phase === "building") {
    if (sp.kind === "rumour") {
      // Grows about 8× in six minutes, slowing as it nears its ceiling.
      s.level = s.level + 0.55 * s.level * Math.max(0, 1 - s.level / s.amp);
      if (s.level >= s.amp * 0.97 || s.statementAt !== null) {
        s.phase = "peak";
        s.holdEnd = t + (s.statementAt !== null ? 1 : kind.hold);
      }
    } else {
      const p = clamp((t - s.start) / kind.rise, 0, 1);
      s.level = s.amp * (1 - (1 - p) * (1 - p));
      if (p >= 1) {
        s.phase = "peak";
        s.holdEnd = t + kind.hold;
      }
    }
  } else if (s.phase === "peak") {
    if (t >= s.holdEnd) s.phase = "easing";
  } else {
    s.level *= Math.pow(0.5, 1 / halfLifeOf(s));
    if (s.level < Math.max(12, 0.02 * s.peak)) {
      s.phase = "over";
      s.level = 0;
    }
  }
  s.peak = Math.max(s.peak, s.level);
  return s;
}

/** Minutes until a spike settles if nothing else changes. */
export function settlesIn(sp: Spike, t: number): number {
  let s = sp;
  let n = 0;
  while (s.phase !== "over" && n < 300) {
    n += 1;
    s = advance(s, t + n);
  }
  return n;
}

function spawn(state: SocialState, k: KindId, r: () => number): SocialState {
  const kind = KINDS[k];
  const amp = kind.amp[0] + r() * (kind.amp[1] - kind.amp[0]);
  const spike: Spike = {
    id: state.nextId,
    kind: k,
    start: state.t,
    amp,
    level: k === "rumour" ? 120 : 0,
    peak: 0,
    phase: "building",
    holdEnd: 0,
    statementAt: null,
    saved: null,
    bulk: 0,
  };
  return { ...state, spikes: [...state.spikes, spike], nextId: state.nextId + 1 };
}

/* Flows: everything a filter can see. */

export type Filter = { kind: "topic" | "platform" | "country" | "sentiment"; index: number } | null;

interface Flow {
  n: number;
  topic: number;
  mix: Mix;
  platforms: number[];
  countries: number[];
  spikeId: number | null;
}

const BASE_MIX: Mix[] = TOPICS.map((x) => x.mix);

/** The sources behind one minute, split by topic. */
function flowsOf(s: Pick<Sample, "base" | "tilt" | "parts" | "t">): Flow[] {
  const flows: Flow[] = [];
  for (let i = 0; i < TOPICS.length; i++) {
    const share = TOPIC_SHARE[i];
    if (!share) continue;
    const m = BASE_MIX[i];
    flows.push({
      n: s.base * share,
      topic: i,
      mix: [m[0] + s.tilt, m[1] - s.tilt / 2, m[2] - s.tilt / 2],
      platforms: BASE_PLATFORMS,
      countries: BASE_COUNTRIES,
      spikeId: null,
    });
  }
  for (const part of s.parts) {
    const kind = KINDS[part.k];
    const platforms = platformsOf(part.k, part.spread);
    const mix = mixOf(part.k, part.stmt);
    for (const [topic, share] of kind.topics) flows.push({ n: part.n * share, topic, mix, platforms, countries: kind.countries, spikeId: part.id });
  }
  return flows;
}

/** How much of a flow a filter keeps, and the flow as the filter sees it. */
function through(f: Flow, filter: Filter): { n: number; mix: Mix; platforms: number[]; countries: number[] } | null {
  if (!filter) return f;
  switch (filter.kind) {
    case "topic":
      return f.topic === filter.index ? f : null;
    case "platform": {
      const share = f.platforms[filter.index];
      if (!share) return null;
      const platforms = f.platforms.map((_, i) => (i === filter.index ? 1 : 0));
      return { n: f.n * share, mix: f.mix, platforms, countries: f.countries };
    }
    case "country": {
      const share = f.countries[filter.index];
      if (!share) return null;
      return { n: f.n * share, mix: f.mix, platforms: f.platforms, countries: f.countries.map((_, i) => (i === filter.index ? 1 : 0)) };
    }
    case "sentiment": {
      const share = f.mix[filter.index];
      if (!share) return null;
      return { n: f.n * share, mix: [0, 1, 2].map((i) => (i === filter.index ? 1 : 0)) as Mix, platforms: f.platforms, countries: f.countries };
    }
  }
}

export interface View {
  total: number;
  platforms: number[];
  sent: Mix;
  topics: number[][];
  countries: number[];
  /** Negative mentions per country. */
  countryNeg: number[];
  /** Platform by topic, and topic by sentiment, for the conversation flow. */
  platformTopic: number[][];
}

function emptyView(): View {
  return {
    total: 0,
    platforms: PLATFORMS.map(() => 0),
    sent: [0, 0, 0],
    topics: TOPICS.map(() => [0, 0, 0]),
    countries: COUNTRIES.map(() => 0),
    countryNeg: COUNTRIES.map(() => 0),
    platformTopic: PLATFORMS.map(() => TOPICS.map(() => 0)),
  };
}

/** Adds up a set of minutes as a filter sees them. */
export function viewOf(samples: Sample[], filter: Filter): View {
  const v = emptyView();
  for (const s of samples) {
    for (const f of flowsOf(s)) {
      const g = through(f, filter);
      if (!g || g.n <= 0) continue;
      v.total += g.n;
      for (let k = 0; k < 3; k++) {
        v.sent[k] += g.n * g.mix[k];
        v.topics[f.topic][k] += g.n * g.mix[k];
      }
      for (let p = 0; p < PLATFORMS.length; p++) {
        const c = g.n * g.platforms[p];
        v.platforms[p] += c;
        v.platformTopic[p][f.topic] += c;
      }
      for (let c = 0; c < COUNTRIES.length; c++) {
        v.countries[c] += g.n * g.countries[c];
        v.countryNeg[c] += g.n * g.countries[c] * g.mix[2];
      }
    }
  }
  return v;
}

/** One minute's platform split and sentiment as a filter sees it. Unfiltered minutes use the stored values. */
export function minuteOf(s: Sample, filter: Filter): { platforms: number[]; sent: Mix; total: number } {
  if (!filter) return { platforms: s.platforms, sent: s.sent, total: s.total };
  const v = viewOf([s], filter);
  return { platforms: v.platforms.map(Math.round), sent: v.sent.map(Math.round) as Mix, total: Math.round(v.total) };
}

/* Authors. */

const authorCache = new Map<number, Author[]>();

/** The 500 tracked authors. Deterministic per seed. */
export function authorsOf(seed: number): Author[] {
  const hit = authorCache.get(seed);
  if (hit) return hit;
  const r = rng(seed * 31 + 7);
  const list: Author[] = Array.from({ length: AUTHORS }, (_, i) => {
    const followers = Math.round(Math.exp(Math.log(800) + r() * Math.log(2500)));
    const big = Math.log10(followers);
    return {
      handle: handleOf(r),
      platform: weighted(r, BASE_PLATFORMS),
      followers,
      engagement: Math.round(clamp(9.5 - big * 1.3 + gauss(r) * 1.2, 0.6, 12) * 10) / 10,
      rate: 0.004 + r() * 0.03,
      mix: (() => {
        const lean = gauss(r) * 0.1;
        return [clamp(0.42 + lean, 0.05, 0.9), 0.45, clamp(0.13 - lean, 0.02, 0.8)] as Mix;
      })(),
      amplifier: i % 36 === 7,
    };
  });
  authorCache.set(seed, list);
  return list;
}

/* Care queues. */

function serve(queues: QueueItem[][], answered: Answer[], credit: number, t: number): number {
  let left = credit;
  while (left >= 1) {
    let best = -1;
    let urgency = -1;
    for (let ch = 0; ch < queues.length; ch++) {
      const head = queues[ch][0];
      if (!head) continue;
      const u = (t - head.at + TRIAGE) / CARE_TARGET[ch];
      if (u > urgency) {
        urgency = u;
        best = ch;
      }
    }
    if (best < 0) return Math.min(left, 1);
    const item = queues[best].shift()!;
    answered.push({ t, wait: t - item.at + TRIAGE, ch: best });
    left -= 1;
  }
  return left;
}

function medianWait(answered: Answer[], t: number, ch: number | null, span = 15): number | null {
  const waits = answered.filter((a) => t - a.t < span && (ch === null || a.ch === ch)).map((a) => a.wait).sort((a, b) => a - b);
  return waits.length ? waits[Math.floor(waits.length / 2)] : null;
}

/** First response per channel: the median of recent replies, or the oldest wait if that is already longer. */
export function channelResponse(s: SocialState, ch: number): number {
  const median = medianWait(s.answered, s.t, ch) ?? TRIAGE;
  const head = s.queues[ch][0];
  return Math.max(median, head ? s.t - head.at + TRIAGE : 0);
}

/* Owned posts. */

function ownedMinute(owned: Owned, t: number, paused: boolean): Owned {
  const m = minuteOfDay(t);
  let published = owned.published;
  let held = owned.held;
  if (m === 0) {
    published = [];
    held = 0;
  }
  if (OWNED_AT.includes(m)) {
    if (paused) held += 1;
    else published = [...published, m];
  }
  if (!paused && held > 0 && m % 10 === 0) {
    published = [...published, m];
    held -= 1;
  }
  const impressions = published.reduce((a, at) => a + 2400 * Math.exp(-Math.max(0, m - at) / 90), 0);
  const totals: Owned["totals"] = m === 0 ? [0, 0, 0, 0] : [...owned.totals];
  totals[0] += impressions;
  totals[1] += impressions * 0.048;
  totals[2] += impressions * 0.012;
  totals[3] += impressions * 0.012 * 0.038;
  return { published, held, totals };
}

/* Detection. */

function detect(state: SocialState, sample: Sample, spikes: Spike[]): { detections: Detection[]; marker: Marker | null; opened: Detection | null } {
  const excess = sample.total - sample.expected;
  const threshold = Math.max(150, 0.3 * sample.expected);
  const live = spikes.filter((sp) => sp.phase !== "over");
  const newest = live.filter((sp) => sp.level >= 100).sort((a, b) => b.start - a.start)[0];
  const lead = newest ?? [...live].sort((a, b) => b.level - a.level)[0];
  let detections = state.detections;
  const [open, ...rest] = detections;
  if (open && open.end === null) {
    const takeover = !!newest && newest.id !== open.spikeId && newest.start > open.start && excess > threshold;
    if (takeover) detections = [{ ...open, end: sample.t }, ...rest];
    else {
      const quiet = excess < threshold * 0.5 ? open.quiet + 1 : 0;
      const higher = sample.total > open.peak;
      const next: Detection = {
        ...open,
        peak: higher ? sample.total : open.peak,
        peakAt: higher ? sample.t : open.peakAt,
        mentions: open.mentions + sample.total,
        negative: open.negative + sample.sent[2],
        quiet,
        end: quiet >= 3 ? sample.t : null,
      };
      return { detections: [next, ...rest], marker: null, opened: null };
    }
  } else if (excess <= threshold) return { detections, marker: null, opened: null };
  const kind = lead ? KINDS[lead.kind] : null;
  const d: Detection = {
    id: state.nextId,
    start: sample.t,
    spikeId: lead?.id ?? null,
    cause: kind?.cause ?? "Unexplained rise",
    tone: kind?.tone ?? "info",
    expected: sample.expected,
    peak: sample.total,
    peakAt: sample.t,
    mentions: sample.total,
    negative: sample.sent[2],
    end: null,
    quiet: 0,
  };
  return { detections: [d, ...detections].slice(0, DETECTIONS), marker: { text: d.cause, tone: d.tone }, opened: d };
}

function alert(state: { alerts: AlertItem[]; nextId: number }, t: number, status: Status, title: string, detail: string, spikeId: number | null = null) {
  state.alerts = [{ id: state.nextId, t, status, title, detail, spikeId }, ...state.alerts].slice(0, ALERTS);
  state.nextId += 1;
}

const negShare = (s: Sample) => s.sent[2] / Math.max(1, s.total);

/* One minute. */

export function step(state: SocialState): SocialState {
  return minute(state, true);
}

function minute(state: SocialState, live: boolean): SocialState {
  const t = state.t + 1;
  const r = noise(state.seed, t);
  let s: SocialState = { ...state, t };

  // Script: the rumour scenario posts the official statement itself if nobody has.
  if (s.script && t - s.script.start === STATEMENT_AT) {
    const sp = s.spikes.find((x) => x.id === s.script!.rumourId);
    if (sp && sp.statementAt === null) s = postStatement(s, "Official statement posted by the scenario");
  }

  const active = s.spikes.some((sp) => sp.phase !== "over");
  if (live && !s.script && !active && t >= s.nextOrganic) {
    s = spawn(s, pick(r, ORGANIC), r);
    s = { ...s, nextOrganic: t + 35 + Math.floor(r() * 40) };
  }

  const spikes = s.spikes.map((sp) => advance(sp, t)).filter((sp) => sp.phase !== "over" || t - sp.start < HISTORY);

  const expected = expectedAt(t);
  const rumourLevel = spikes.filter((sp) => sp.kind === "rumour").reduce((a, sp) => a + sp.level, 0);
  const base = Math.max(0, expected * (1 + 0.06 * gauss(r)));
  const tilt = (r() - 0.5) * 0.06;
  const parts: Part[] = spikes
    .filter((sp) => sp.phase !== "over" && sp.level > 0)
    .map((sp) => ({
      id: sp.id,
      k: sp.kind,
      n: sp.level * (1 + 0.05 * gauss(r)),
      spread: clamp((t - sp.start) / KINDS[sp.kind].spreadMin, 0, 1),
      stmt: sp.statementAt === null ? 0 : clamp((t - sp.statementAt) / 6, 0, 1),
    }));
  const flows = flowsOf({ base, tilt, parts, t });
  const view = viewOf([{ base, tilt, parts, t } as Sample], null);
  const sent = view.sent.map(Math.round) as Mix;
  const total = sent[0] + sent[1] + sent[2];
  const rivals = BRANDS.slice(1).map((b, i) => Math.round(b.base * dayShape(t) * (1 + 0.07 * gauss(r)) * (1 + (i === 0 ? rumourLevel / 60000 : rumourLevel / 150000))));
  const lo = expected * 0.8;
  const hi = expected * 1.2;

  // Care: questions arrive per channel, responders answer the most overdue first.
  const queues = s.queues.map((q) => [...q]);
  let nextId = s.nextId;
  for (const f of flows) {
    const sp = f.spikeId !== null ? spikes.find((x) => x.id === f.spikeId) : null;
    const rate = sp ? KINDS[sp.kind].reply * (sp.statementAt !== null ? STATEMENT_REPLIES : 1) : 1;
    for (let ch = 0; ch < PLATFORMS.length; ch++) {
      const expectedAsks = f.n * f.platforms[ch] * (sp ? rate : CARE_RATE[ch]);
      const n = Math.floor(expectedAsks + r());
      for (let i = 0; i < n && queues[ch].length < QUEUE_CAP; i++) queues[ch].push({ id: nextId++, at: t, topic: f.topic });
    }
  }
  const answered = s.answered.filter((a) => t - a.t < 60);
  const credit = serve(queues, answered, s.credit + s.responders * PER_RESPONDER, t);

  const frt = medianWait(answered, t, null);
  const allRivals = sum(rivals);
  const anomaly = total / hi;

  const draft: Sample = {
    t,
    label: clockLabel(t),
    expected: Math.round(expected),
    lo: Math.round(lo),
    hi: Math.round(hi),
    base,
    tilt,
    parts,
    platforms: view.platforms.map(Math.round),
    sent,
    total,
    rivals,
    net: Math.round(((sent[0] - sent[2]) / Math.max(1, total)) * 100),
    sov: (total / Math.max(1, total + allRivals)) * 100,
    anomaly,
    reach: total * REACH_PER_MENTION * (1 + rumourLevel / 40000),
    frt,
    cases: 0,
    status: "normal",
    marker: null,
  };

  const work = { alerts: s.alerts, nextId };
  const found = detect({ ...s, nextId: work.nextId }, draft, spikes);
  if (found.opened) {
    work.nextId += 1;
    const d = found.opened;
    alert(work, t, d.tone === "bad" ? "watch" : "normal", `Spike: ${d.cause}`, `${Math.round((d.peak / Math.max(1, d.expected)) * 10) / 10}× the expected volume`, d.spikeId);
  }
  for (const prev of s.detections) {
    const now = found.detections.find((x) => x.id === prev.id);
    if (prev.end === null && now && now.end !== null) alert(work, t, "normal", `Spike settled: ${now.cause}`, `Lasted ${now.end - now.start} min, peak ${Math.round(now.peak).toLocaleString("en-US")} a minute`, now.spikeId);
  }

  // Watch above 3× the band; crisis when the negative share has been above 40% and rising for five minutes.
  const history = [...s.samples, draft];
  const recent = history.slice(-6);
  const rising = recent.length === 6 && recent.slice(1).every((x) => negShare(x) > 0.4) && negShare(recent[5]) > negShare(recent[0]);
  let crisis = s.crisis;
  let closed = s.closed;
  if (!crisis && rising) {
    const lead = spikes.filter((sp) => sp.phase !== "over" && KINDS[sp.kind].tone === "bad").sort((a, b) => b.level - a.level)[0];
    crisis = { id: work.nextId++, openedAt: t, spikeId: lead?.id ?? null, paused: true, closedAt: null, calm: 0 };
    alert(work, t, "critical", "Crisis mode on", `Negative share ${Math.round(negShare(draft) * 100)}% and rising. Scheduled posts paused`, crisis.spikeId);
  } else if (crisis) {
    const calm = negShare(draft) < 0.25 ? crisis.calm + 1 : 0;
    crisis = { ...crisis, calm };
    if (calm >= 6) {
      closed = [{ ...crisis, closedAt: t }, ...closed].slice(0, 4);
      alert(work, t, "normal", "Crisis case closed", `Open ${t - crisis.openedAt} min. Scheduled posts resumed`, crisis.spikeId);
      crisis = null;
    }
  }
  const wasWatch = s.samples.length > 0 && s.samples[s.samples.length - 1].anomaly >= 3;
  if (anomaly >= 3 && !wasWatch) alert(work, t, "watch", "Volume above 3× the expected band", `${Math.round(total).toLocaleString("en-US")} mentions a minute`, found.detections[0]?.spikeId ?? null);

  // Care SLA alerts when a channel first goes past twice its target.
  for (let ch = 0; ch < PLATFORMS.length; ch++) {
    const head = queues[ch][0];
    const before = s.queues[ch][0];
    const late = head ? t - head.at + TRIAGE > CARE_TARGET[ch] * 2 : false;
    const wasLate = before ? state.t - before.at + TRIAGE > CARE_TARGET[ch] * 2 : false;
    if (late && !wasLate) alert(work, t, "watch", `${PLATFORMS[ch]} replies behind`, `Oldest message waiting ${t - head!.at + TRIAGE} min against a ${CARE_TARGET[ch]} min target`);
  }

  const openCases = (crisis ? 1 : 0) + found.detections.filter((d) => d.end === null && d.tone === "bad" && d.spikeId !== crisis?.spikeId).length;
  const status: Status = crisis ? "critical" : anomaly >= 3 ? "watch" : "normal";
  let marker: Marker | null = s.pending;
  const sample: Sample = { ...draft, cases: openCases, status, marker: found.marker ?? marker };
  if (found.marker) marker = s.pending;
  else marker = null;

  // Authors: tracked accounts post in proportion to the volume. Amplifiers carry the rumour.
  const authors = authorsOf(s.seed);
  const scale = base / BRANDS[0].base;
  const authorCount = s.authorCount.slice();
  const authorNeg = s.authorNeg.slice();
  for (let i = 0; i < authors.length; i++) {
    const a = authors[i];
    const extra = a.amplifier ? rumourLevel / 900 : rumourLevel / 60000;
    const n = (a.rate * scale + extra) * (0.4 + r() * 1.2);
    const neg = a.amplifier && rumourLevel > 50 ? 0.85 : a.mix[2] + (rumourLevel / Math.max(1, total)) * 0.4;
    authorCount[i] = authorCount[i] * (59 / 60) + n;
    authorNeg[i] = authorNeg[i] * (59 / 60) + n * clamp(neg, 0, 1);
  }

  // Buckets for the 24 h view: close one every 15 minutes.
  let buckets = s.buckets;
  if (minuteOfDay(t) % BUCKET === BUCKET - 1) {
    const span = history.slice(-BUCKET);
    buckets = [...buckets, bucketOf(span, t - BUCKET + 1)].slice(-DAY_BUCKETS);
  }

  const owned = ownedMinute(s.owned, t, crisis?.paused ?? false);

  let script = s.script;
  let nextOrganic = s.nextOrganic;
  if (script && t - script.start >= SCENARIO_MINUTES) {
    script = null;
    nextOrganic = Math.max(nextOrganic, t + 30);
  }

  return {
    ...s,
    spikes,
    samples: [...s.samples, sample].slice(-HISTORY),
    buckets,
    detections: found.detections,
    queues,
    answered,
    credit,
    crisis,
    closed,
    owned,
    authorCount,
    authorNeg,
    alerts: work.alerts,
    pending: marker,
    script,
    nextOrganic,
    nextId: work.nextId,
  };
}

function bucketOf(span: Sample[], t: number): Bucket {
  const n = Math.max(1, span.length);
  const marked = span.find((x) => x.marker && !x.marker.quiet);
  return {
    t,
    label: clockLabel(t),
    platforms: PLATFORMS.map((_, p) => Math.round(sum(span.map((x) => x.platforms[p])) / n)),
    total: Math.round(sum(span.map((x) => x.total)) / n),
    expected: Math.round(sum(span.map((x) => x.expected)) / n),
    sent: [0, 1, 2].map((k) => Math.round(sum(span.map((x) => x.sent[k])) / n)) as Mix,
    reach: sum(span.map((x) => x.reach)),
    marker: marked?.marker ?? null,
  };
}

/** A calm day so far, drawn from the daily curve, so the 24 h view has history from the start. */
function pastDay(seed: number, until: number): Bucket[] {
  const out: Bucket[] = [];
  const first = until - DAY_BUCKETS * BUCKET;
  const bumps: Record<number, { k: KindId; size: number }> = { 22: { k: "puppy", size: 0.5 }, 51: { k: "delivery", size: 0.35 }, 74: { k: "taste", size: 0.3 } };
  for (let b = 0; b < DAY_BUCKETS; b++) {
    const t = first + b * BUCKET;
    const r = noise(seed, t - 50000);
    const e = expectedAt(t + 7);
    const bump = bumps[b];
    const extra = bump ? e * bump.size : bumps[b - 1] ? e * bumps[b - 1].size * 0.35 : 0;
    const base = e * (1 + 0.04 * gauss(r));
    const total = Math.round(base + extra);
    const kindMix = bump ? KINDS[bump.k].mix : null;
    const sent = [0, 1, 2].map((k) => Math.round(base * BRANDS[0].mix[k] + extra * (kindMix ? kindMix[k] : BRANDS[0].mix[k]))) as Mix;
    out.push({
      t,
      label: clockLabel(t),
      platforms: BASE_PLATFORMS.map((w, p) => Math.round(base * w + (bump ? extra * KINDS[bump.k].spread[p] : extra * w))),
      total,
      expected: Math.round(e),
      sent,
      reach: total * BUCKET * REACH_PER_MENTION,
      marker: bump ? { text: KINDS[bump.k].cause, tone: KINDS[bump.k].tone } : null,
    });
  }
  return out;
}

export function createSocial(seed = 21): SocialState {
  const authors = authorsOf(seed);
  const t0 = -HISTORY;
  let owned: Owned = { published: [], held: 0, totals: [0, 0, 0, 0] };
  for (let t = t0 - minuteOfDay(t0); t <= t0; t++) owned = ownedMinute(owned, t, false);
  let s: SocialState = {
    seed,
    t: t0,
    samples: [],
    buckets: pastDay(seed, t0 - (minuteOfDay(t0) % BUCKET)),
    spikes: [],
    detections: [],
    queues: PLATFORMS.map(() => []),
    answered: [],
    credit: 0,
    responders: BASE_RESPONDERS,
    crisis: null,
    closed: [],
    owned,
    authorCount: authors.map((a) => a.rate * 60),
    authorNeg: authors.map((a) => a.rate * 60 * a.mix[2]),
    alerts: [],
    pending: null,
    nextOrganic: 24,
    script: null,
    nextId: 1,
  };
  for (let i = 0; i < HISTORY; i++) {
    if (i === 38) s = spawn(s, "vet", noise(seed, -997));
    if (i === 96) s = spawn(s, "puppy", noise(seed, -998));
    s = minute(s, false);
  }
  return s;
}

/* Actions. */

/** The live negative spike a statement would answer. */
export function statementTarget(s: SocialState): Spike | null {
  return (
    s.spikes.filter((sp) => sp.phase !== "over" && KINDS[sp.kind].tone === "bad" && sp.statementAt === null).sort((a, b) => b.level - a.level)[0] ?? null
  );
}

export function postStatement(s: SocialState, detail = "Posted from the crisis panel"): SocialState {
  const target = statementTarget(s);
  if (!target) return s;
  const before = settlesIn(target, s.t);
  const posted: Spike = { ...target, statementAt: s.t };
  if (posted.phase === "building") posted.amp = Math.max(posted.level * 1.15, 1);
  else if (posted.phase === "peak") posted.holdEnd = s.t;
  posted.saved = Math.max(0, before - settlesIn(posted, s.t));
  const topics = new Set(KINDS[target.kind].topics.map(([i]) => i));
  let bulk = 0;
  const answered = [...s.answered];
  const queues = s.queues.map((q, ch) => {
    const related = q.filter((x) => topics.has(x.topic));
    const take = new Set(related.slice(0, Math.ceil(related.length * BULK_REPLY)).map((x) => x.id));
    bulk += take.size;
    for (const x of q) if (take.has(x.id)) answered.push({ t: s.t, wait: s.t - x.at + TRIAGE, ch });
    return q.filter((x) => !take.has(x.id));
  });
  posted.bulk = bulk;
  const work = { alerts: s.alerts, nextId: s.nextId };
  alert(work, s.t, "normal", "Official statement posted", `${detail}. Answered ${bulk} waiting messages`, target.id);
  return {
    ...s,
    spikes: s.spikes.map((sp) => (sp.id === target.id ? posted : sp)),
    queues,
    answered,
    pending: { text: "Statement", tone: "info", quiet: true },
    alerts: work.alerts,
    nextId: work.nextId,
  };
}

export function toggleResponders(s: SocialState): SocialState {
  return { ...s, responders: s.responders === BASE_RESPONDERS ? BASE_RESPONDERS + EXTRA_RESPONDERS : BASE_RESPONDERS };
}

export function togglePosts(s: SocialState): SocialState {
  if (!s.crisis) return s;
  const paused = !s.crisis.paused;
  const work = { alerts: s.alerts, nextId: s.nextId };
  alert(work, s.t, paused ? "watch" : "normal", paused ? "Scheduled posts paused" : "Scheduled posts resumed", paused ? "Held until the crisis case closes" : "Held posts go out over the next hour");
  return { ...s, crisis: { ...s.crisis, paused }, alerts: work.alerts, nextId: work.nextId };
}

export function startRumour(s: SocialState): SocialState {
  const cleared = { ...s, spikes: s.spikes.map((sp) => (sp.phase === "over" ? sp : { ...sp, phase: "easing" as Phase })) };
  const next = spawn(cleared, "rumour", noise(s.seed, s.t * 13 + 1));
  return { ...next, script: { start: s.t, rumourId: s.nextId } };
}

/** Ends the scenario early: the rumour fades fast and the board settles back to normal. */
export function stopRumour(s: SocialState): SocialState {
  if (!s.script) return s;
  const id = s.script.rumourId;
  return {
    ...s,
    script: null,
    nextOrganic: Math.max(s.nextOrganic, s.t + 30),
    spikes: s.spikes.map((sp) => (sp.id === id && sp.phase !== "over" ? { ...sp, phase: "easing" as Phase, statementAt: sp.statementAt ?? s.t, saved: sp.saved ?? 0 } : sp)),
  };
}

/* Read-outs. */

export function spikeOf(s: SocialState, id: number | null): Spike | null {
  return id === null ? null : (s.spikes.find((sp) => sp.id === id) ?? null);
}

export interface PostRow {
  handle: string;
  platform: number;
  text: string;
  shares: number;
  s: 0 | 1 | 2;
}

/** The 20 most-shared posts behind a spike. Deterministic per spike. */
export function topPosts(seed: number, spike: Spike | null, peak: number): PostRow[] {
  const r = rng(seed * 977 + (spike?.id ?? 3) * 131);
  const kind = spike ? KINDS[spike.kind] : null;
  const bank: PostTemplate[] = [...(kind?.posts ?? BASE_POSTS), ...(spike?.statementAt !== null && spike ? STATEMENT_POSTS : [])];
  const platforms = spike ? platformsOf(spike.kind, 1) : BASE_PLATFORMS;
  const top = Math.max(400, peak * 3);
  return Array.from({ length: 20 }, (_, i) => {
    const template = bank[(i + Math.floor(r() * bank.length)) % bank.length];
    return {
      handle: handleOf(r),
      platform: weighted(r, platforms),
      text: template.text,
      shares: Math.round(top * Math.pow(0.78, i) * (0.85 + r() * 0.3)),
      s: template.s,
    };
  })
    .sort((a, b) => b.shares - a.shares);
}

export function emotionsOf(s: SocialState, brand: number): number[] {
  const recent = s.samples.slice(-15);
  const r = noise(s.seed, Math.floor(s.t / 5) * 5 + brand * 101);
  const v = EMOTION_BASE[brand].map((x) => x * (1 + 0.05 * gauss(r)));
  if (brand === 0 && recent.length) {
    const neg = sum(recent.map((x) => x.sent[2])) / Math.max(1, sum(recent.map((x) => x.total)));
    const shift = Math.max(0, neg - BRANDS[0].mix[2]) * 100;
    v[0] -= shift * 0.32;
    v[1] -= shift * 0.28;
    v[2] += shift * 0.12;
    v[3] += shift * 0.1;
    v[4] += shift * 0.5;
    v[5] += shift * 0.32;
  }
  const clamped = v.map((x) => Math.max(1, x));
  const total = sum(clamped);
  return clamped.map((x) => Math.round((x / total) * 1000) / 10);
}
