import { rng } from "@/lib/data";
import type { Tone } from "@/components/dashboards/kit";

/**
 * A fictional card network, one tick per second.
 *
 * Every second the model splits the traffic into three crowds: genuine cardholders,
 * fraudsters with stolen cards and, during an attack, a card-testing bot. Each crowd
 * gets a fraud score from its own distribution and then meets the network's rules,
 * the optional 3-D Secure challenge and finally the issuer. The same function runs
 * with a lever flipped to price every action before the lead takes it.
 */

export const TICK_MS = 1000;
export const WINDOW = 60;
export const NETWORK = "Halyard card network";
export const BIN = "4519 30";
export const CAPACITY = 6000;
const BASE_TPS = 3800;
const BASE_FRAUD = 3.4;
const STAND_IN_LIMIT = 250;
export const BAND = 200;
export const THRESHOLDS = [600, 650, 700, 750, 800, 850];
const DEFAULT_THRESHOLD = 750;
export const TARGET = { approval: 95, fraudBps: 7, goodPct: 0.2 };

export type Scenario = "normal" | "testing" | "outage";
export type LeverId = "threeDS" | "velocity" | "binBlock" | "standIn";

export interface Levers {
  threshold: number;
  threeDS: boolean;
  velocity: boolean;
  binBlock: boolean;
  standIn: boolean;
}

export const REASONS = ["Insufficient funds", "Invalid card or CVV", "Risk rules", "Failed 3-D Secure", "Issuer unavailable", "Other issuer declines"] as const;
const R_FUNDS = 0;
const R_INVALID = 1;
const R_RULES = 2;
const R_3DS = 3;
const R_DOWN = 4;
const R_OTHER = 5;

export interface Party {
  id: string;
  name: string;
  share: number;
  p95: number;
}

export const ISSUERS: Party[] = [
  { id: "alder", name: "Alderbrook Bank", share: 0.24, p95: 182 },
  { id: "bramble", name: "Bramblecrest Credit Union", share: 0.11, p95: 236 },
  { id: "copper", name: "Copperleaf Bank", share: 0.19, p95: 204 },
  { id: "drift", name: "Driftmoor Savings", share: 0.12, p95: 248 },
  { id: "ember", name: "Emberfield Trust", share: 0.18, p95: 195 },
  { id: "fox", name: "Foxhollow Bank", share: 0.16, p95: 214 },
];
const TEST_ISSUER = 2;
export const DOWN_ISSUER = 3;

export const ACQUIRERS: Party[] = [
  { id: "larch", name: "Larchmont Merchant Services", share: 0.38, p95: 88 },
  { id: "pine", name: "Pinegate Payments", share: 0.34, p95: 101 },
  { id: "salt", name: "Saltmarsh Acquiring", share: 0.28, p95: 114 },
];
const TEST_ACQUIRER = 2;

export const CATEGORIES = ["Groceries", "Fuel", "Restaurants", "Travel", "Electronics", "Digital goods"];
export const REGIONS = ["North", "South", "East", "West", "Cross-border"];
const CAT_SHARE = [0.26, 0.12, 0.18, 0.09, 0.12, 0.23];
const CAT_DECLINE = [0.032, 0.038, 0.03, 0.056, 0.062, 0.074];
const REGION_SHARE = [0.24, 0.22, 0.2, 0.22, 0.12];
const REGION_MULT = [1, 1.05, 0.95, 1, 1.6];
const DOWN_REGION = [0.1, 0.62, 0.08, 0.12, 0.08];
const TEST_CAT = 5;
const TEST_REGION = 4;

/** Share of Copperleaf's cardholders on the attacked BIN range. */
const BIN_SHARE = 0.035;
const TICKET = { genuine: 62, fraud: 140, test: 1.2 };
const ISSUER_DECLINE = { funds: 0.024, invalid: 0.005, other: 0.013 };
const ISSUER_FRAUD_CATCH = 0.35;
const TIMEOUTS = 0.0001;
const VELOCITY = { genuine: [0.0001, 0.0006], fraud: [0.05, 0.2], test: [0.3, 0.9] };
const CHALLENGE_FAIL = { genuine: 0.15, fraud: 0.85, test: 0.97 };
const TEST_VALID = 0.06;
const STAND_IN_APPROVE = 0.9;

// Fraud scores, 0 to 999. Each crowd is a logistic curve, genuine has a small risky tail.
type Curve = [weight: number, mu: number, s: number][];
const GENUINE: Curve = [
  [0.985, 170, 65],
  [0.015, 500, 105],
];
const FRAUD: Curve = [[1, 760, 62]];
const TESTING: Curve = [[1, 705, 85]];

const above = (curve: Curve, x: number) => curve.reduce((t, [w, mu, s]) => t + w / (1 + Math.exp((x - mu) / s)), 0);
const tailOf = (curve: Curve) => {
  const lo = above(curve, 0);
  const hi = above(curve, 1000);
  return (x: number) => (above(curve, Math.max(0, Math.min(1000, x))) - hi) / (lo - hi);
};
/** Share of each crowd that scores at or above `x`. */
export const tail = { genuine: tailOf(GENUINE), fraud: tailOf(FRAUD), test: tailOf(TESTING) };

export const BUCKET = 50;
export const BUCKETS = 1000 / BUCKET;
const bucketsOf = (t: (x: number) => number) => Array.from({ length: BUCKETS }, (_, i) => t(i * BUCKET) - t((i + 1) * BUCKET));
const SCORE_BINS = { genuine: bucketsOf(tail.genuine), fraud: bucketsOf(tail.fraud), test: bucketsOf(tail.test) };

export interface Traffic {
  genuine: number;
  fraud: number;
  test: number;
  /** 0 when Driftmoor answers, 1 when it is fully down. */
  down: number;
}

/** What happened in one second. Counts are per second. */
interface Flow {
  attempts: number;
  approved: number;
  approvedValue: number;
  fraudAttempts: number;
  fraudApproved: number;
  fraudValue: number;
  /** Card-testing authorisations that came back approved: cards the tester now knows are live. */
  exposed: number;
  /** Genuine cardholders turned away by rules, 3-D Secure or an unreachable issuer. */
  goodDeclined: number;
  reasons: number[];
  hits: { score: number; velocity: number; bin: number; challenged: number; standIn: number };
  issuers: { attempts: number; approved: number }[];
  acquirers: { attempts: number; approved: number }[];
}

interface Crowd {
  n: number;
  tail: (x: number) => number;
  bin: number;
  velocity: number;
  fail: number;
  kind: "genuine" | "fraud" | "test";
}

/** Runs one second of traffic through the rules and the issuers. Pure and cheap, so it can be called once per lever to price actions. */
function outcome(tr: Traffic, lv: Levers): Flow {
  const reasons = [0, 0, 0, 0, 0, 0];
  const hits = { score: 0, velocity: 0, bin: 0, challenged: 0, standIn: 0 };
  const issuers = ISSUERS.map(() => ({ attempts: 0, approved: 0 }));
  let approved = 0;
  let approvedValue = 0;
  let fraudApproved = 0;
  let fraudValue = 0;
  let exposed = 0;
  let goodDeclined = 0;

  const pass = (crowd: Crowd, issuer: number) => {
    let n = crowd.n;
    if (n <= 0) return;
    issuers[issuer].attempts += n;
    const genuine = crowd.kind === "genuine";
    const declined = (count: number, reason: number) => {
      reasons[reason] += count;
      if (genuine && (reason === R_RULES || reason === R_3DS || reason === R_DOWN)) goodDeclined += count;
    };

    const bin = lv.binBlock ? n * crowd.bin : 0;
    hits.bin += bin;
    declined(bin, R_RULES);
    n -= bin;

    const scored = n * crowd.tail(lv.threshold);
    hits.score += scored;
    declined(scored, R_RULES);

    const band = lv.threeDS ? n * (crowd.tail(lv.threshold - BAND) - crowd.tail(lv.threshold)) : 0;
    hits.challenged += band;
    declined(band * crowd.fail, R_3DS);
    n -= scored + band * crowd.fail;

    const velocity = n * crowd.velocity;
    hits.velocity += velocity;
    declined(velocity, R_RULES);
    n -= velocity;

    const down = issuer === DOWN_ISSUER ? tr.down : 0;
    let ok = 0;
    if (down > 0) {
      const off = n * down;
      if (lv.standIn) {
        const yes = off * STAND_IN_APPROVE;
        hits.standIn += yes;
        ok += yes;
        declined(off - yes, R_DOWN);
      } else {
        declined(off, R_DOWN);
      }
      n -= off;
    }
    const lost = n * TIMEOUTS;
    declined(lost, R_DOWN);
    n -= lost;

    if (crowd.kind === "genuine") {
      declined(n * ISSUER_DECLINE.funds, R_FUNDS);
      declined(n * ISSUER_DECLINE.invalid, R_INVALID);
      declined(n * ISSUER_DECLINE.other, R_OTHER);
      ok += n * (1 - ISSUER_DECLINE.funds - ISSUER_DECLINE.invalid - ISSUER_DECLINE.other);
    } else if (crowd.kind === "fraud") {
      declined(n * ISSUER_FRAUD_CATCH, R_OTHER);
      ok += n * (1 - ISSUER_FRAUD_CATCH);
    } else {
      declined(n * 0.9, R_INVALID);
      declined(n * (0.1 - TEST_VALID), R_OTHER);
      ok += n * TEST_VALID;
    }

    issuers[issuer].approved += ok;
    approved += ok;
    const ticket = TICKET[crowd.kind];
    approvedValue += ok * ticket;
    if (!genuine) {
      fraudApproved += ok;
      fraudValue += ok * ticket;
      if (crowd.kind === "test") exposed += ok;
    }
  };

  const v = lv.velocity ? 1 : 0;
  ISSUERS.forEach((p, i) => {
    const bin = i === TEST_ISSUER ? BIN_SHARE : 0;
    pass({ n: tr.genuine * p.share, tail: tail.genuine, bin, velocity: VELOCITY.genuine[v], fail: CHALLENGE_FAIL.genuine, kind: "genuine" }, i);
    pass({ n: tr.fraud * p.share, tail: tail.fraud, bin, velocity: VELOCITY.fraud[v], fail: CHALLENGE_FAIL.fraud, kind: "fraud" }, i);
  });
  pass({ n: tr.test, tail: tail.test, bin: 1, velocity: VELOCITY.test[v], fail: CHALLENGE_FAIL.test, kind: "test" }, TEST_ISSUER);

  // Acquirers carry everyone in proportion, except the bot, which comes through one merchant.
  const flat = { attempts: tr.genuine + tr.fraud, approved: approved - exposed };
  const acquirers = ACQUIRERS.map((p, i) => ({
    attempts: flat.attempts * p.share + (i === TEST_ACQUIRER ? tr.test : 0),
    approved: flat.approved * p.share + (i === TEST_ACQUIRER ? exposed : 0),
  }));

  return {
    attempts: tr.genuine + tr.fraud + tr.test,
    approved,
    approvedValue,
    fraudAttempts: tr.fraud + tr.test,
    fraudApproved,
    fraudValue,
    exposed,
    goodDeclined,
    reasons,
    hits,
    issuers,
    acquirers,
  };
}

/** The effect of switching a lever on, measured on the current traffic. Per minute. */
export interface Effect {
  fraudStopped: number;
  goodDeclined: number;
}

export function effectOf(tr: Traffic, lv: Levers, id: LeverId): Effect {
  const on = outcome(tr, { ...lv, [id]: true });
  const off = outcome(tr, { ...lv, [id]: false });
  return { fraudStopped: (off.fraudApproved - on.fraudApproved) * 60, goodDeclined: (on.goodDeclined - off.goodDeclined) * 60 };
}

export interface ThresholdPoint {
  threshold: number;
  caught: number;
  goodPerMin: number;
}

/** Fraud stopped against good customers declined, for every threshold, on the current traffic. */
export function tradeoff(tr: Traffic, lv: Levers): ThresholdPoint[] {
  return THRESHOLDS.map((threshold) => {
    const f = outcome(tr, { ...lv, threshold });
    const caught = f.fraudAttempts > 0 ? 1 - f.fraudApproved / f.fraudAttempts : 0;
    return { threshold, caught: caught * 100, goodPerMin: f.goodDeclined * 60 };
  });
}

export interface Sample {
  tick: number;
  /** Seconds since midnight, local network time. */
  sec: number;
  genuine: number;
  fraud: number;
  test: number;
  attempts: number;
  approved: number;
  approvedValue: number;
  fraudAttempts: number;
  fraudApproved: number;
  fraudValue: number;
  exposed: number;
  goodDeclined: number;
  reasons: number[];
  hits: Flow["hits"];
  marker: Marker | null;
}

interface Marker {
  text: string;
  tone: Tone;
}

export interface Health {
  approval: number;
  p95: number;
  timeouts: number;
  share: number;
}

export interface LogEntry {
  id: number;
  sec: number;
  tone: Tone | null;
  text: string;
  detail?: string[];
}

interface Flags {
  lowApproval: boolean;
  overTarget: boolean;
  testSeen: boolean;
  contained: boolean;
  downSeen: boolean;
  milestone: number;
}

export interface Net {
  seed: number;
  tick: number;
  startSec: number;
  scenario: Scenario;
  scenarioTick: number;
  levers: Levers;
  /** Card-testing bot intensity, 0 to 1. It grows while the bot gets approvals and gives up when it stops getting them. */
  attack: number;
  traffic: Traffic;
  samples: Sample[];
  issuers: Health[];
  acquirers: Health[];
  heat: number[][];
  exposedTotal: number;
  standInTotal: number;
  log: LogEntry[];
  logId: number;
  flags: Flags;
  marker: Marker | null;
}

const gauss = (rand: () => number) => (rand() + rand() + rand() - 1.5) * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (from: number, to: number, k: number) => from + (to - from) * k;

const DEFAULT_LEVERS: Levers = { threshold: DEFAULT_THRESHOLD, threeDS: false, velocity: false, binBlock: false, standIn: false };

export function createNet(seed: number, now: number): Net {
  const d = new Date(now);
  const startSec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() - WINDOW;
  let net: Net = {
    seed,
    tick: 0,
    startSec,
    scenario: "normal",
    scenarioTick: 0,
    levers: DEFAULT_LEVERS,
    attack: 0,
    traffic: { genuine: BASE_TPS, fraud: BASE_FRAUD, test: 0, down: 0 },
    samples: [],
    issuers: ISSUERS.map((p) => ({ approval: 95.6, p95: p.p95, timeouts: TIMEOUTS * 100, share: p.share * 100 })),
    acquirers: ACQUIRERS.map((p) => ({ approval: 95.6, p95: p.p95, timeouts: 0, share: p.share * 100 })),
    heat: CATEGORIES.map(() => REGIONS.map(() => 0)),
    exposedTotal: 0,
    standInTotal: 0,
    log: [],
    logId: 0,
    flags: { lowApproval: false, overTarget: false, testSeen: false, contained: false, downSeen: false, milestone: 0 },
    marker: null,
  };
  for (let i = 0; i < WINDOW; i++) net = stepNet(net, true);
  // A little history so the log does not start empty. Times are relative to now.
  const history: [ago: number, tone: Tone | null, text: string, detail?: string[]][] = [
    [1260, null, "Settlement files sent to all six issuers"],
    [780, "warn", `${ISSUERS[5].name} latency above 300 ms`, ["Back to normal after 40 seconds"]],
    [420, "info", "Block threshold reviewed and kept at 750"],
    [0, "info", `Monitoring ${NETWORK}`, ["Six issuers online"]],
  ];
  for (const [ago, tone, text, detail] of history) {
    net = { ...addLog(net, tone, text, detail) };
    net.log[0] = { ...net.log[0], sec: net.startSec + net.tick - ago };
  }
  return net;
}

function addLog(net: Net, tone: Tone | null, text: string, detail?: string[]): Net {
  const sec = net.startSec + net.tick;
  return { ...net, logId: net.logId + 1, log: [{ id: net.logId + 1, sec, tone, text, detail }, ...net.log].slice(0, 40) };
}

function heatOf(tr: Traffic, flow: Flow, lv: Levers): number[][] {
  const base = CAT_SHARE.reduce((t, c, i) => t + c * REGION_SHARE.reduce((u, r, j) => u + r * CAT_DECLINE[i] * REGION_MULT[j], 0), 0);
  const norm = (ISSUER_DECLINE.funds + ISSUER_DECLINE.invalid + ISSUER_DECLINE.other) / base;
  const genuineFlow = outcome({ ...tr, fraud: 0, test: 0, down: 0 }, lv);
  const rules = tr.genuine > 0 ? (genuineFlow.reasons[R_RULES] + genuineFlow.reasons[R_3DS]) / tr.genuine : 0;
  const testPass = tr.test > 0 ? flow.exposed / tr.test : 0;
  const offDecline = lv.standIn ? 1 - STAND_IN_APPROVE : 1;
  return CATEGORIES.map((_, c) =>
    REGIONS.map((_, r) => {
      const share = (ISSUERS[DOWN_ISSUER].share * DOWN_REGION[r]) / REGION_SHARE[r];
      let rate = CAT_DECLINE[c] * REGION_MULT[r] * norm + rules + share * tr.down * offDecline;
      if (c === TEST_CAT && r === TEST_REGION && tr.test > 0) {
        const g = tr.genuine * CAT_SHARE[c] * REGION_SHARE[r];
        rate = (g * rate + tr.test * (1 - testPass)) / (g + tr.test);
      }
      return clamp(rate * 100, 0, 100);
    }),
  );
}

/** Advances the network by one second. */
export function stepNet(net: Net, warmup = false): Net {
  const tick = net.tick + 1;
  const rand = rng(net.seed * 7919 + tick * 104729);
  const t = net.startSec + tick;
  const lv = net.levers;

  // Traffic: a slow daily swell, a faster ripple and noise.
  const wave = 1 + 0.06 * Math.sin((2 * Math.PI * t) / 240) + 0.025 * Math.sin((2 * Math.PI * t) / 37 + 1);
  const genuine = BASE_TPS * wave * (1 + 0.012 * gauss(rand));
  const fraud = Math.max(0, BASE_FRAUD * (1 + 0.3 * gauss(rand)));

  // The bot keeps going while it learns which cards are live, and drifts away when it stops learning.
  let attack = net.attack;
  if (net.scenario === "testing") {
    const probe = outcome({ genuine: 0, fraud: 0, test: 1, down: 0 }, lv).exposed;
    attack = probe > 0.01 ? Math.min(1, attack + 0.09) : Math.max(0.03, attack * 0.86);
  } else {
    attack = attack * 0.7 < 0.005 ? 0 : attack * 0.7;
  }
  const test = 700 * attack * (1 + 0.08 * gauss(rand));
  const down = net.scenario === "outage" ? Math.min(1, net.traffic.down + 0.25) : Math.max(0, net.traffic.down - 0.12);
  const traffic: Traffic = { genuine, fraud, test, down };

  const flow = outcome(traffic, lv);
  const sample: Sample = {
    tick,
    sec: t,
    genuine,
    fraud,
    test,
    attempts: flow.attempts,
    approved: flow.approved,
    approvedValue: flow.approvedValue,
    fraudAttempts: flow.fraudAttempts,
    fraudApproved: flow.fraudApproved,
    fraudValue: flow.fraudValue,
    exposed: flow.exposed,
    goodDeclined: flow.goodDeclined,
    reasons: flow.reasons,
    hits: flow.hits,
    marker: net.marker,
  };

  const noise = () => 1 + 0.04 * gauss(rand);
  const issuers = ISSUERS.map((p, i) => {
    const f = flow.issuers[i];
    const prev = net.issuers[i];
    const load = f.attempts / Math.max(1, genuine * p.share + fraud * p.share);
    const d = i === DOWN_ISSUER ? down : 0;
    const p95 = d > 0 ? ease(p.p95 * (1 + 0.6 * (load - 1)), 3000, d) : p.p95 * (1 + 0.6 * (load - 1)) * noise();
    return {
      approval: ease(prev.approval, f.attempts > 0 ? (f.approved / f.attempts) * 100 : 0, 0.5),
      p95: ease(prev.p95, p95, 0.5),
      timeouts: (TIMEOUTS + d * 0.97 * (1 - TIMEOUTS)) * 100,
      share: (f.attempts / flow.attempts) * 100,
    };
  });
  const acquirers = ACQUIRERS.map((p, i) => {
    const f = flow.acquirers[i];
    const prev = net.acquirers[i];
    const load = f.attempts / Math.max(1, (genuine + fraud) * p.share);
    return {
      approval: ease(prev.approval, f.attempts > 0 ? (f.approved / f.attempts) * 100 : 0, 0.5),
      p95: ease(prev.p95, p.p95 * (1 + 0.5 * (load - 1)) * noise(), 0.5),
      timeouts: 0,
      share: (f.attempts / flow.attempts) * 100,
    };
  });
  const target = heatOf(traffic, flow, lv);
  const heat = target.map((row, c) => row.map((v, r) => ease(net.heat[c][r] || v, v, 0.5)));

  const next: Net = {
    ...net,
    tick,
    attack,
    traffic,
    samples: [...net.samples.slice(1 - WINDOW), sample],
    issuers,
    acquirers,
    heat,
    exposedTotal: net.exposedTotal + flow.exposed,
    standInTotal: net.standInTotal + flow.hits.standIn * TICKET.genuine,
    marker: null,
  };
  return warmup ? next : detect(next, flow);
}

/** Watches the numbers and writes to the alert log the way a monitoring rule would. */
function detect(net: Net, flow: Flow): Net {
  let next = net;
  const flags = { ...net.flags };
  const approval = (flow.approved / flow.attempts) * 100;
  const w = windowOf(net);

  if (!flags.lowApproval && approval < 92) {
    flags.lowApproval = true;
    next = addLog(next, "bad", `Approval rate fell to ${approval.toFixed(1)}%`);
  } else if (flags.lowApproval && approval > 94.5) {
    flags.lowApproval = false;
    next = addLog(next, "ok", `Approval rate back to ${approval.toFixed(1)}%`);
  }

  if (!flags.overTarget && w.fraudBps > TARGET.fraudBps && w.seconds >= 20) {
    flags.overTarget = true;
    next = addLog(next, "warn", `Fraud rate ${w.fraudBps.toFixed(1)} bps, over the ${TARGET.fraudBps} bps target`);
  } else if (flags.overTarget && w.fraudBps < TARGET.fraudBps - 1) {
    flags.overTarget = false;
    next = addLog(next, "ok", `Fraud rate back under target at ${w.fraudBps.toFixed(1)} bps`);
  }

  if (net.scenario === "testing") {
    if (!flags.testSeen && net.traffic.test > 120) {
      flags.testSeen = true;
      next = addLog(next, "bad", `Card testing on BIN ${BIN}`, ["Thousands of small online tries from one merchant"]);
    }
    const milestones = [100, 500, 1000, 2500, 5000];
    const reached = milestones.filter((m) => net.exposedTotal >= m).pop() ?? 0;
    if (reached > flags.milestone) {
      flags.milestone = reached;
      next = addLog(next, "bad", `${reached.toLocaleString("en-US")} cards confirmed live by the tester`);
    }
    if (flags.testSeen && !flags.contained && net.attack < 0.1) {
      flags.contained = true;
      next = addLog(next, "ok", "Card testing contained", ["The bot stopped getting approvals"]);
    } else if (flags.contained && net.attack > 0.3) {
      flags.contained = false;
      next = addLog(next, "bad", "Card testing is back", ["The bot found a gap in the rules"]);
    }
  }

  if (net.scenario === "outage" && !flags.downSeen && net.traffic.down > 0.5) {
    flags.downSeen = true;
    next = addLog(next, "bad", `${ISSUERS[DOWN_ISSUER].name} not responding`, ["Timeouts above 90%"]);
  } else if (net.scenario !== "outage" && flags.downSeen && net.traffic.down === 0) {
    flags.downSeen = false;
    next = addLog(next, "ok", `${ISSUERS[DOWN_ISSUER].name} answering again`);
  }

  return { ...next, flags };
}

export function setScenario(net: Net, scenario: Scenario): Net {
  if (net.scenario === scenario) return net;
  const text: Record<Scenario, string> = {
    normal: "Back to a normal day",
    testing: `A bot starts testing cards on BIN ${BIN}`,
    outage: `${ISSUERS[DOWN_ISSUER].name} stops answering`,
  };
  const marker: Record<Scenario, Marker> = {
    normal: { text: "Normal", tone: "ok" },
    testing: { text: "Card testing", tone: "bad" },
    outage: { text: "Outage", tone: "bad" },
  };
  const flags = scenario === "testing" ? { ...net.flags, testSeen: false, contained: false, milestone: 0 } : net.flags;
  const next = { ...net, scenario, scenarioTick: net.tick, flags, exposedTotal: scenario === "testing" ? 0 : net.exposedTotal, marker: marker[scenario] };
  return addLog(next, scenario === "normal" ? "info" : "warn", text[scenario]);
}

export const LEVERS: { id: LeverId; title: string; detail: (lv: Levers) => string; marker: string; log: [on: string, off: string] }[] = [
  {
    id: "threeDS",
    title: "Step up to 3-D Secure",
    detail: (lv) => `Challenge scores ${lv.threshold - BAND} to ${lv.threshold - 1}`,
    marker: "3-D Secure",
    log: ["3-D Secure step-up switched on", "3-D Secure step-up switched off"],
  },
  { id: "velocity", title: "Tighten velocity rule", detail: () => "Three tries per card in ten minutes", marker: "Velocity", log: ["Velocity rule tightened", "Velocity rule back to standard"] },
  { id: "binBlock", title: `Block BIN ${BIN}`, detail: () => "Every card in the range", marker: "BIN block", log: [`BIN ${BIN} blocked`, `BIN ${BIN} unblocked`] },
  {
    id: "standIn",
    title: `Stand in for ${ISSUERS[DOWN_ISSUER].name.split(" ")[0]}`,
    detail: () => `Approve up to $${STAND_IN_LIMIT} when it is down`,
    marker: "Stand-in",
    log: [`Standing in for ${ISSUERS[DOWN_ISSUER].name}`, `Stand-in for ${ISSUERS[DOWN_ISSUER].name} switched off`],
  },
];

export function setLever(net: Net, id: LeverId, on: boolean): Net {
  if (net.levers[id] === on) return net;
  const lever = LEVERS.find((l) => l.id === id);
  const effect = effectOf(net.traffic, net.levers, id);
  const sign = on ? 1 : -1;
  const next = { ...net, levers: { ...net.levers, [id]: on }, marker: { text: `${lever?.marker ?? id} ${on ? "on" : "off"}`, tone: "info" as Tone } };
  return addLog(next, "info", lever ? lever.log[on ? 0 : 1] : id, tradeText({ fraudStopped: effect.fraudStopped * sign, goodDeclined: effect.goodDeclined * sign }));
}

const about = (n: number) => Math.abs(Math.round(n)).toLocaleString("en-US");

/** Plain-English price of an action, one line each, for the log. */
function tradeText(e: Effect): string[] {
  const fraud = Math.round(e.fraudStopped) === 0 ? "No change to fraud" : e.fraudStopped > 0 ? `Stops about ${about(e.fraudStopped)} more fraud attempts a minute` : `Lets about ${about(e.fraudStopped)} more fraud attempts through a minute`;
  const good =
    Math.round(e.goodDeclined) === 0 ? "No change for good customers" : e.goodDeclined > 0 ? `Declines about ${about(e.goodDeclined)} more good customers a minute` : `Saves about ${about(e.goodDeclined)} good customers a minute`;
  return [fraud, good];
}

export function setThreshold(net: Net, threshold: number): Net {
  if (net.levers.threshold === threshold) return net;
  const next = { ...net, levers: { ...net.levers, threshold }, marker: { text: `Threshold ${threshold}`, tone: "info" as Tone } };
  return addLog(next, "info", `Block threshold moved to ${threshold}`);
}

export interface Minute {
  seconds: number;
  attempts: number;
  approvalPct: number;
  fraudBps: number;
  goodPerMin: number;
  goodPct: number;
  fraudCaughtPct: number;
  valuePerMin: number;
  hitsPerMin: Flow["hits"];
  reasonsPerSec: number[];
}

/** Totals over the last minute of samples. */
export function windowOf(net: Net): Minute {
  const s = net.samples;
  const sum = (f: (x: Sample) => number) => s.reduce((t, x) => t + f(x), 0);
  const seconds = s.length;
  const attempts = sum((x) => x.attempts);
  const approvedValue = sum((x) => x.approvedValue);
  const genuine = sum((x) => x.genuine);
  const fraudAttempts = sum((x) => x.fraudAttempts);
  const scale = 60 / Math.max(1, seconds);
  const hit = (k: keyof Flow["hits"]) => sum((x) => x.hits[k]) * scale;
  return {
    seconds,
    attempts,
    approvalPct: attempts > 0 ? (sum((x) => x.approved) / attempts) * 100 : 0,
    fraudBps: approvedValue > 0 ? (sum((x) => x.fraudValue) / approvedValue) * 10000 : 0,
    goodPerMin: sum((x) => x.goodDeclined) * scale,
    goodPct: genuine > 0 ? (sum((x) => x.goodDeclined) / genuine) * 100 : 0,
    fraudCaughtPct: fraudAttempts > 0 ? (1 - sum((x) => x.fraudApproved) / fraudAttempts) * 100 : 0,
    valuePerMin: approvedValue * scale,
    hitsPerMin: { score: hit("score"), velocity: hit("velocity"), bin: hit("bin"), challenged: hit("challenged"), standIn: hit("standIn") },
    reasonsPerSec: REASONS.map((_, i) => sum((x) => x.reasons[i]) / Math.max(1, seconds)),
  };
}

/** Transactions per score bucket over the last minute, genuine and fraud. */
export function scoreHistogram(net: Net): { genuine: number[]; fraud: number[] } {
  const g = net.samples.reduce((t, x) => t + x.genuine, 0);
  const f = net.samples.reduce((t, x) => t + x.fraud, 0);
  const tt = net.samples.reduce((t, x) => t + x.test, 0);
  return {
    genuine: SCORE_BINS.genuine.map((p) => g * p),
    fraud: SCORE_BINS.fraud.map((p, i) => f * p + tt * SCORE_BINS.test[i]),
  };
}

export type IssuerStatus = { text: string; tone: Tone };

export function issuerStatus(net: Net, i: number): IssuerStatus {
  const h = net.issuers[i];
  if (i === DOWN_ISSUER && net.traffic.down > 0.5) return net.levers.standIn ? { text: "On stand-in", tone: "warn" } : { text: "Not responding", tone: "bad" };
  if (h.approval < 90) return { text: "Approval drop", tone: "bad" };
  if (h.p95 > 300) return { text: "Slow", tone: "warn" };
  return { text: "Healthy", tone: "ok" };
}

export function acquirerStatus(net: Net, i: number): IssuerStatus {
  const h = net.acquirers[i];
  if (h.approval < 90) return { text: "Approval drop", tone: "bad" };
  if (h.p95 > 160) return { text: "Slow", tone: "warn" };
  return { text: "Healthy", tone: "ok" };
}

export const clockOf = (sec: number) => {
  const s = ((sec % 86400) + 86400) % 86400;
  const p = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return `${p(s / 3600)}:${p((s % 3600) / 60)}:${p(s % 60)}`;
};

export const lastSample = (net: Net) => net.samples[net.samples.length - 1];
export const approvalOf = (x: Sample) => (x.attempts > 0 ? (x.approved / x.attempts) * 100 : 0);
