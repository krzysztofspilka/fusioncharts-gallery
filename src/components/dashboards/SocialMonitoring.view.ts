import { BRANDS, CARE_TARGET, CITIES, COUNTRIES, EMOTIONS, PLATFORMS, TOPICS, type Mix } from "@/components/dashboards/SocialMonitoring.data";
import type { AuthorDot, FlowData, HotCity, StreamPoint, TopicTile } from "@/components/dashboards/SocialMonitoring.charts";
import {
  authorsOf,
  BUCKET,
  channelResponse,
  emotionsOf,
  expectedAt,
  LIVE_WINDOW,
  minuteOf,
  viewOf,
  type Filter,
  type Sample,
  type SocialState,
  type Status,
} from "@/components/dashboards/SocialMonitoring.sim";

/**
 * Read-outs for the screen. Pure functions of the simulation state and the board filter.
 */

export type Range = "live" | "1h" | "24h" | "replay";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function pointOf(s: Sample, filter: Filter): StreamPoint {
  const m = minuteOf(s, filter);
  const share = filter ? m.total / Math.max(1, s.total) : 1;
  return { t: s.t, label: s.label, platforms: m.platforms, lo: s.lo * share, hi: s.hi * share, marker: s.marker };
}

/** The hero stream for a time range. Replay shows the half hour that ends at the cursor. */
export function streamPoints(state: SocialState, range: Range, filter: Filter, cursor: number): StreamPoint[] {
  if (range === "24h") {
    return state.buckets.map((b) => ({ t: b.t, label: b.label, platforms: b.platforms, lo: b.expected * 0.8, hi: b.expected * 1.2, marker: b.marker }));
  }
  if (range === "replay") {
    const end = Math.min(state.samples.length, cursor + 1);
    return state.samples.slice(Math.max(0, end - LIVE_WINDOW), end).map((s) => pointOf(s, filter));
  }
  const n = range === "1h" ? 60 : LIVE_WINDOW;
  return state.samples.slice(-n).map((s) => pointOf(s, filter));
}

export function pulsePoints(state: SocialState, filter: Filter): { t: number; label: string; sent: Mix }[] {
  return state.samples.slice(-LIVE_WINDOW).map((s) => ({ t: s.t, label: s.label, sent: minuteOf(s, filter).sent }));
}

export function netOf(samples: Sample[], filter: Filter): number {
  if (!filter) {
    const pos = sum(samples.map((x) => x.sent[0]));
    const neg = sum(samples.map((x) => x.sent[2]));
    return Math.round(((pos - neg) / Math.max(1, sum(samples.map((x) => x.total)))) * 100);
  }
  const v = viewOf(samples, filter);
  return Math.round(((v.sent[0] - v.sent[2]) / Math.max(1, v.total)) * 100);
}

export function negativeShare(samples: Sample[], filter: Filter): number {
  const v = filter ? viewOf(samples, filter) : null;
  const neg = v ? v.sent[2] : sum(samples.map((x) => x.sent[2]));
  const total = v ? v.total : sum(samples.map((x) => x.total));
  return neg / Math.max(1, total);
}

/** Mentions by platform and brand over the last hour, for the Marimekko. Rows are platforms, columns brands. */
export function voiceByPlatform(state: SocialState): number[][] {
  const hour = state.samples.slice(-60);
  return PLATFORMS.map((_, p) => [
    sum(hour.map((s) => s.platforms[p])),
    ...BRANDS.slice(1).map((b, i) => sum(hour.map((s) => s.rivals[i])) * b.platforms[p]),
  ]);
}

export function shareOfVoice(state: SocialState): number[] {
  const rows = voiceByPlatform(state);
  const totals = BRANDS.map((_, i) => sum(rows.map((r) => r[i])));
  const all = sum(totals) || 1;
  return totals.map((x) => (x / all) * 100);
}

/** Topic tiles: volume in the last 15 min, coloured by how net sentiment moved against the hour before. */
export function topicTiles(state: SocialState, limit = 18): TopicTile[] {
  const now = viewOf(state.samples.slice(-15), null);
  const before = viewOf(state.samples.slice(-75, -15), null);
  const net = (m: number[]) => ((m[0] - m[2]) / Math.max(1, m[0] + m[1] + m[2])) * 100;
  return TOPICS.map((_, i) => {
    const count = sum(now.topics[i]);
    const prev = sum(before.topics[i]) / 4;
    const isNew = prev < count * 0.05 && count > 50;
    // A topic that did not exist an hour ago is compared with the brand's usual tone.
    const change = isNew ? net(now.topics[i]) - net(BRANDS[0].mix) : net(now.topics[i]) - net(before.topics[i]);
    return { topic: i, count, change: Math.round(change), net: Math.round(net(now.topics[i])), isNew };
  })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/** Platform, then the top topics, then sentiment, over the last 15 min. */
export function flowData(state: SocialState, filter: Filter, top = 8): FlowData {
  const v = viewOf(state.samples.slice(-15), filter);
  const ranked = TOPICS.map((_, i) => i)
    .filter((i) => sum(v.topics[i]) > 0)
    .sort((a, b) => sum(v.topics[b]) - sum(v.topics[a]));
  const topics = ranked.slice(0, top);
  const rest = ranked.slice(top);
  const other = rest.length > 0;
  const platformTopic = PLATFORMS.map((_, p) => [...topics.map((i) => v.platformTopic[p][i]), ...(other ? [sum(rest.map((i) => v.platformTopic[p][i]))] : [])]);
  const topicSent = [...topics.map((i) => v.topics[i]), ...(other ? [[0, 1, 2].map((k) => sum(rest.map((i) => v.topics[i][k])))] : [])];
  return { platforms: v.platforms, topics, other, platformTopic, topicSent };
}

export function authorDots(state: SocialState, limit = 26): AuthorDot[] {
  const authors = authorsOf(state.seed);
  return authors
    .map((a, i) => {
      const n = state.authorCount[i];
      const neg = state.authorNeg[i] / Math.max(0.001, n);
      const pos = Math.max(0, 1 - neg - a.mix[1]);
      return { handle: a.handle, platform: a.platform, followers: a.followers, engagement: a.engagement, mentions: n, net: Math.round((pos - neg) * 100) };
    })
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, limit);
}

export interface Geo {
  counts: number[];
  negative: number[];
  hot: HotCity[];
}

/** Mentions per country over 15 min, and the cities running well above their usual level. */
export function geoOf(state: SocialState, filter: Filter): Geo {
  const span = state.samples.slice(-15);
  const v = viewOf(span, filter);
  const share = filter ? v.total / Math.max(1, sum(span.map((s) => s.total))) : 1;
  const expected = sum(span.map((s) => expectedAt(s.t))) * share;
  const base = COUNTRIES.map((c) => c.weight / sum(COUNTRIES.map((x) => x.weight)));
  const hot = CITIES.map((c, i) => {
    const count = v.countries[c.country] * c.share;
    const usual = expected * base[c.country] * c.share;
    return { city: i, count, excess: count - usual, negative: v.countryNeg[c.country] / Math.max(1, v.countries[c.country]) };
  }).filter((h) => h.excess > Math.max(120, h.count * 0.3));
  return { counts: v.countries, negative: COUNTRIES.map((_, i) => v.countryNeg[i] / Math.max(1, v.countries[i])), hot };
}

export interface BrandRow {
  name: string;
  mentions: number;
  net: number;
  sov: number;
  emotion: string;
}

/** One row per brand for the side-by-side comparison. */
export function brandRows(state: SocialState): BrandRow[] {
  const last = state.samples[state.samples.length - 1];
  const sov = shareOfVoice(state);
  const recent = state.samples.slice(-15);
  return BRANDS.map((b, i) => {
    const values = emotionsOf(state, i);
    const top = values.indexOf(Math.max(...values));
    const net =
      i === 0
        ? netOf(recent, null)
        : Math.round((b.mix[0] - b.mix[2]) * 100 + Math.sin((state.t + i * 17) / 9) * 3 - (i === 1 ? 0 : sum(recent.map((s) => s.parts.reduce((a, p) => a + p.n, 0))) / 4000));
    return { name: b.name, mentions: i === 0 ? last.total : last.rivals[i - 1], net, sov: sov[i], emotion: EMOTIONS[top] };
  });
}

export interface CareRow {
  channel: number;
  value: number;
  target: number;
  waiting: number;
  status: Status;
}

export function careRows(state: SocialState): CareRow[] {
  return PLATFORMS.map((_, ch) => {
    const value = channelResponse(state, ch);
    const target = CARE_TARGET[ch];
    return { channel: ch, value, target, waiting: state.queues[ch].length, status: value > target * 2 ? "critical" : value > target ? "watch" : "normal" };
  });
}

/** Reach over the last 24 h: closed buckets plus the minutes since the last one closed. */
export function reach24h(state: SocialState): number {
  const closedUntil = state.buckets.length ? state.buckets[state.buckets.length - 1].t + BUCKET : -Infinity;
  const open = state.samples.filter((s) => s.t >= closedUntil);
  return sum(state.buckets.map((b) => b.reach)) + sum(open.map((s) => s.reach));
}
