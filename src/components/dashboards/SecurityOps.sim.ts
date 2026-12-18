/**
 * A seeded, pure simulation of a 24/7 security operations centre at Quillon Dynamics (fictional).
 * `stepSoc` advances it by one tick and never mutates the previous state, so old states can be replayed.
 */

import { rng } from "@/lib/data";
import { CELLS, cellIndex } from "@/components/dashboards/SecurityOps.attack";
import { ANALYSTS, COUNTRIES, GROUP, GROUPS, onShift, PROFILE, SEVERITY_SHARE, SLA, SOURCES, SRC, type Severity, type SlaSeverity } from "@/components/dashboards/SecurityOps.data";

type Status = "normal" | "watch" | "critical" | "offline";

export const TICK_MS = 1000;
/** Simulated seconds per tick while live: five times real time. */
export const LIVE_DT = 5;
/** Simulated seconds per tick while the scenario plays: an hour in 90 seconds. */
const SCENARIO_DT = 40;
export const SCENARIO_TICKS = 90;
const START_T = 13 * 3600 + 40 * 60;
export const STREAM_N = 60;
const MINUTES_N = 60;
const BUCKETS_N = 288;
const RAIL_N = 40;
const DAY = 86_400;
const ALERTS_PER_MIN = 2.1;
/** Escalated incidents and confirmed true positives before the simulation starts today. */
const INCIDENTS_BEFORE = 6;
/** How long a queued alert waits on average, in seconds. */
const QUEUE_TAU = 1500;
export const QUEUE_WATCH = 50;
const DROP_WATCH = 0.5;

export interface Point {
  t: number;
  eps: number[];
}

export interface Period {
  /** Start of the period, simulated seconds since midnight. */
  t: number;
  eps: number[];
  sev: number[];
  groups: number[];
  queue: number;
  fp: number;
  crit: number;
}

interface Acc {
  t: number;
  epsSum: number[];
  span: number;
  sev: number[];
  groups: number[];
}

interface RailItem {
  id: string;
  status: Status;
  t: number;
  title: string;
  detail?: string;
  incident?: string;
  cell?: number;
}

export interface Week {
  /** Monday of the week, as a day offset from today. */
  day: number;
  n: Record<SlaSeverity, number>;
  mttd: Record<SlaSeverity, number>;
  mttr: Record<SlaSeverity, number>;
}

type NodeKind = "external" | "account" | "host";
type NodeRole = "compromised" | "touched" | "blocked";

export interface GNode {
  id: string;
  label: string;
  kind: NodeKind;
  role: NodeRole;
  note: string;
  x: number;
  y: number;
  nx: number;
  ny: number;
}

interface GLink {
  from: string;
  to: string;
  label: string;
  blocked?: boolean;
}

interface Task {
  row: string;
  label: string;
  start: number;
  /** Null while the step is still going on. */
  end: number | null;
  detected: number | null;
  cell: number;
}

interface Mark {
  t: number;
  label: string;
  kind: "confirm" | "contain";
}

export interface Incident {
  id: string;
  title: string;
  severity: Severity;
  start: number;
  detected: number;
  confirmed: number | null;
  contained: number | null;
  closed: number | null;
  owner: string;
  rows: string[];
  tasks: Task[];
  marks: Mark[];
  nodes: GNode[];
  links: GLink[];
  /** Heat-map cells seen in this incident, alerting or not. */
  cells: number[];
  scenario?: boolean;
}

export interface Soc {
  seed: number;
  tick: number;
  t: number;
  stream: Point[];
  minutes: Period[];
  buckets: Period[];
  accMin: Acc;
  accBucket: Acc;
  cells: number[];
  today: { events: number; alerts: number; incidents: number; confirmed: number };
  queue: number;
  fp: number;
  weeks: Week[];
  load: { hour: number; rows: (number | null)[][] };
  origins: { blocked: number[]; suspicious: number[]; surge: number[] };
  contained: Record<string, number>;
  rail: RailItem[];
  railSeq: number;
  drop: { source: number; factor: number; until: number } | null;
  breach: { id: string; since: number } | null;
  fired: Record<string, true>;
  scenario: { t0: number; tick: number; id: string } | null;
  /** Scenario beats that happened, with their time, or -1 when containment blocked them. */
  beats: Record<string, number>;
  archived: Incident[];
  recorded: string[];
  runs: number;
}

/* ---------------------------------------------------------------- helpers */

export const hourOf = (t: number) => (((t % DAY) + DAY) % DAY) / 3600;
const pad = (n: number) => String(n).padStart(2, "0");
export function clock(t: number): string {
  const s = ((Math.floor(t) % DAY) + DAY) % DAY;
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}`;
}
export function clockS(t: number): string {
  const s = ((Math.floor(t) % DAY) + DAY) % DAY;
  return `${clock(s)}:${pad(s % 60)}`;
}
export function span(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

const at = (h: number, m: number) => h * 3600 + m * 60;

function diurnal(t: number): number {
  const h = hourOf(t);
  return 0.6 + 0.4 * Math.exp(-((h - 13) ** 2) / (2 * 3.6 ** 2));
}

function gauss(r: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

function poisson(r: () => number, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss(r)));
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= r();
  } while (p > limit);
  return k - 1;
}

function picker(weights: number[]): (r: () => number) => number {
  const cum: number[] = [];
  let total = 0;
  for (const w of weights) cum.push((total += w));
  return (r) => {
    const x = r() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
}

const TACTIC_COUNT = new Map<string, number>();
for (const c of CELLS) TACTIC_COUNT.set(c.id, (TACTIC_COUNT.get(c.id) ?? 0) + 1);
const pickCell = picker(CELLS.map((c) => PROFILE[c.id].weight / (TACTIC_COUNT.get(c.id) ?? 1)));
const pickGroup = picker(GROUPS.map((g) => g.weight));
const pickSeverity = picker(SEVERITY_SHARE);

const SEV_INDEX: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Heat-map cell of a technique under a tactic, by ATT&CK ids. */
const C = (tactic: string, technique: string) => cellIndex(tactic, technique);
const IA = "TA0001";
const EXE = "TA0002";
const CRED = "TA0006";
const DISC = "TA0007";
const LAT = "TA0008";
const COLL = "TA0009";
const CMD = "TA0011";
const EXF = "TA0010";
const IMP = "TA0040";
const EVA = "TA0005";

/* ---------------------------------------------------------------- incidents of the day */

const STATIC: Incident[] = [
  {
    id: "INC-4119",
    title: "Malware quarantined on an office laptop",
    severity: "medium",
    start: at(8, 6),
    detected: at(8, 9),
    confirmed: at(8, 15),
    contained: at(8, 31),
    closed: at(9, 40),
    owner: "Grace M.",
    rows: ["Execution", "Command and control", "Response"],
    tasks: [
      { row: "Execution", label: "Fake invoice opened", start: at(8, 6), end: at(8, 9), detected: at(8, 9), cell: C(EXE, "T1204") },
      { row: "Command and control", label: "Tool download, blocked", start: at(8, 9), end: at(8, 11), detected: at(8, 10), cell: C(CMD, "T1105") },
    ],
    marks: [
      { t: at(8, 15), label: "Confirmed", kind: "confirm" },
      { t: at(8, 31), label: "OFF-LT-2231 isolated", kind: "contain" },
    ],
    nodes: [
      { id: "r.castell", label: "r.castell", kind: "account", role: "touched", note: "Opened the attachment", x: 14, y: 50, nx: 20, ny: 15 },
      { id: "OFF-LT-2231", label: "OFF-LT-2231", kind: "host", role: "compromised", note: "Malware ran, quarantined", x: 50, y: 50, nx: 50, ny: 50 },
      { id: "dl-site", label: "Download site", kind: "external", role: "blocked", note: "Blocked at the proxy", x: 86, y: 50, nx: 80, ny: 85 },
    ],
    links: [
      { from: "r.castell", to: "OFF-LT-2231", label: "Opened attachment" },
      { from: "OFF-LT-2231", to: "dl-site", label: "Download blocked", blocked: true },
    ],
    cells: [C(EXE, "T1204"), C(CMD, "T1105")],
  },
  {
    id: "INC-4124",
    title: "Risky app consent on a sales mailbox",
    severity: "high",
    start: at(10, 41),
    detected: at(11, 2),
    confirmed: at(11, 10),
    contained: at(11, 49),
    closed: null,
    owner: "Tomás R.",
    rows: ["Initial access", "Credential access", "Collection", "Response"],
    tasks: [
      { row: "Initial access", label: "Consent phishing email", start: at(10, 41), end: at(10, 44), detected: null, cell: C(IA, "T1566") },
      { row: "Credential access", label: "App granted a mailbox token", start: at(10, 44), end: at(10, 46), detected: at(11, 2), cell: C(CRED, "T1528") },
      { row: "Collection", label: "Mail read through the app", start: at(10, 46), end: at(11, 49), detected: at(11, 5), cell: C(COLL, "T1114") },
    ],
    marks: [
      { t: at(11, 10), label: "Confirmed", kind: "confirm" },
      { t: at(11, 49), label: "Token revoked", kind: "contain" },
    ],
    nodes: [
      { id: "oauth-app", label: "Unverified app", kind: "external", role: "compromised", note: "Consent revoked", x: 12, y: 50, nx: 25, ny: 14 },
      { id: "j.morrow", label: "j.morrow", kind: "account", role: "compromised", note: "Granted the app access", x: 48, y: 50, nx: 50, ny: 50 },
      { id: "SALES-SHARE", label: "SALES-SHARE", kind: "host", role: "touched", note: "Files listed, none taken", x: 86, y: 50, nx: 75, ny: 86 },
    ],
    links: [
      { from: "oauth-app", to: "j.morrow", label: "Token granted" },
      { from: "j.morrow", to: "SALES-SHARE", label: "Listed files" },
    ],
    cells: [C(IA, "T1566"), C(CRED, "T1528"), C(COLL, "T1114")],
  },
  {
    id: "INC-4126",
    title: "Cryptominer on a build server",
    severity: "medium",
    start: at(12, 58),
    detected: at(13, 12),
    confirmed: at(13, 20),
    contained: null,
    closed: null,
    owner: "Idris K.",
    rows: ["Initial access", "Execution", "Impact", "Response"],
    tasks: [
      { row: "Initial access", label: "Exploit on the CI web console", start: at(12, 58), end: at(13, 1), detected: null, cell: C(IA, "T1190") },
      { row: "Execution", label: "Miner script", start: at(13, 1), end: at(13, 5), detected: at(13, 12), cell: C(EXE, "T1059") },
      { row: "Impact", label: "Mining on CI-BUILD-07", start: at(13, 5), end: null, detected: at(13, 12), cell: C(IMP, "T1496") },
    ],
    marks: [{ t: at(13, 20), label: "Confirmed", kind: "confirm" }],
    nodes: [
      { id: "scanner", label: "Internet scanner", kind: "external", role: "compromised", note: "Exploited the CI console", x: 12, y: 50, nx: 25, ny: 14 },
      { id: "CI-BUILD-07", label: "CI-BUILD-07", kind: "host", role: "compromised", note: "Miner running", x: 50, y: 50, nx: 50, ny: 50 },
      { id: "ARTIFACT-02", label: "ARTIFACT-02", kind: "host", role: "blocked", note: "SSH attempt refused", x: 86, y: 50, nx: 75, ny: 86 },
    ],
    links: [
      { from: "scanner", to: "CI-BUILD-07", label: "Exploit" },
      { from: "CI-BUILD-07", to: "ARTIFACT-02", label: "SSH refused", blocked: true },
    ],
    cells: [C(IA, "T1190"), C(EXE, "T1059"), C(IMP, "T1496")],
  },
];

/** Ids of everything a containment action can apply to in the scenario. */
const ACCOUNT = "dana.whitlow";
const LAPTOP = "FIN-LT-0412";
const FILES = "FS-FIN-02";
const SCENARIO_NODES = [ACCOUNT, LAPTOP, FILES, "VPN-GW-02", "JMP-03", "SQL-PAY-01", "ams-host"];

/** Scenario script, in simulated minutes from the start of the run. */
const BEAT_MIN: Record<string, number> = {
  phish: 2,
  click: 6,
  link: 7,
  spray: 10,
  sprayAlert: 11,
  mfa: 12,
  travel: 13,
  vpn: 15,
  rdpAlert: 16,
  confirm: 17,
  dump: 18,
  dumpAlert: 19,
  smb: 21,
  smbAlert: 23,
  scan: 24,
  scanAlert: 25,
  isoLaptop: 26,
  jmp: 28,
  archive: 30,
  archiveAlert: 31,
  exfil: 33,
  isoFiles: 35,
  inbox: 41,
  inboxAlert: 42,
  disable: 49,
};
const BEAT_ORDER = Object.entries(BEAT_MIN).sort((a, b) => a[1] - b[1]);

/* ---------------------------------------------------------------- creation */

function emptyAcc(t: number): Acc {
  return { t, epsSum: SOURCES.map(() => 0), span: 0, sev: [0, 0, 0, 0], groups: GROUPS.map(() => 0) };
}

function epsAt(t: number, r: () => number, drop: Soc["drop"], extra = 0): number[] {
  const f = diurnal(t);
  return SOURCES.map((src, i) => {
    const wave = 0.022 * Math.sin(t / 97 + i * 1.7) + 0.012 * Math.sin(t / 23 + i);
    let v = src.base * f * (1 + wave + 0.012 * gauss(r));
    if (drop && drop.source === i && t < drop.until) v *= drop.factor;
    if (i === SRC.identity) v *= 1 + extra;
    return Math.max(0, v);
  });
}

function syntheticPeriod(t: number, len: number, r: () => number): Period {
  const mid = t + len / 2;
  const eps = epsAt(mid, r, null);
  const lambda = ALERTS_PER_MIN * diurnal(mid) ** 1.5 * (len / 60);
  const n = poisson(r, lambda);
  const sev = [0, 0, 0, 0];
  const groups = GROUPS.map(() => 0);
  for (let k = 0; k < n; k++) {
    sev[pickSeverity(r)] += 1;
    groups[pickGroup(r)] += 1;
  }
  return { t, eps, sev, groups, queue: 16 + 10 * diurnal(mid) + 3 * Math.sin(mid / 2100) + 0.8 * gauss(r), fp: 0.62 + 0.02 * Math.sin(mid / 5300) + 0.004 * gauss(r), crit: 0 };
}

function makeWeeks(r: () => number): Week[] {
  return Array.from({ length: 26 }, (_, i) => {
    const k = 25 - i;
    const trend = k / 25;
    const wob = () => 1 + 0.14 * gauss(r);
    const week: Week = {
      day: -3 - 7 * k,
      n: { critical: Math.max(0, Math.round(1.2 + 1.4 * r())), high: Math.round(7 + 6 * r()), medium: Math.round(32 + 22 * r()) },
      mttd: { critical: (8 + 5 * trend) * wob(), high: (17 + 9 * trend) * wob(), medium: (38 + 22 * trend) * wob() },
      mttr: { critical: (44 + 22 * trend) * wob(), high: (175 + 70 * trend) * wob(), medium: (430 + 220 * trend) * wob() },
    };
    if (k === 9) week.mttr.critical = 78;
    if (k === 4) week.mttr.high = 262;
    if (k === 0) {
      week.n = { critical: 1, high: 4, medium: 17 };
      week.mttd = { critical: 7.5, high: 16.2, medium: 36 };
      week.mttr = { critical: 41, high: 168, medium: 410 };
    }
    return week;
  });
}

function loadValue(a: number, hourAbs: number, bonus: number): number {
  const r = rng(9001 + a * 131 + hourAbs * 7);
  const base = 2.5 + (a % 7) * 0.55;
  return Math.max(0, Math.round(base + 2.2 * r() + 1.4 * Math.sin(hourAbs / 3 + a) + bonus));
}

function loadColumn(hourAbs: number, bonus: (a: number) => number): (number | null)[] {
  const h = ((hourAbs % 24) + 24) % 24;
  return ANALYSTS.map((an, a) => (onShift(an, h) ? loadValue(a, hourAbs, bonus(a)) : null));
}

export function createSoc(seed = 7): Soc {
  const r = rng(seed);
  const t = START_T;
  const buckets = Array.from({ length: BUCKETS_N }, (_, i) => syntheticPeriod(t - 300 * (BUCKETS_N - i), 300, r));
  const minutes = Array.from({ length: MINUTES_N }, (_, i) => syntheticPeriod(t - 60 * (MINUTES_N - i), 60, r));
  const stream = Array.from({ length: STREAM_N }, (_, i) => {
    const pt = t - LIVE_DT * (STREAM_N - 1 - i);
    return { t: pt, eps: epsAt(pt, r, null) };
  });
  const todays = buckets.filter((b) => b.t >= 0);
  const alerts = todays.reduce((a, b) => a + b.sev.reduce((x, y) => x + y, 0), 0);
  const cells = CELLS.map(() => 0);
  for (let k = 0; k < alerts; k++) cells[pickCell(r)] += 1;
  for (const inc of STATIC) for (const c of inc.cells) cells[c] += 1 + Math.floor(r() * 3);
  const hour = Math.floor(t / 3600);
  const rows = ANALYSTS.map(() => [] as (number | null)[]);
  for (let h = hour - 23; h <= hour; h++) {
    const col = loadColumn(h, () => 0);
    col.forEach((v, a) => rows[a].push(v));
  }
  const s: Soc = {
    seed,
    tick: 0,
    t,
    stream,
    minutes,
    buckets,
    accMin: emptyAcc(Math.floor(t / 60) * 60),
    accBucket: emptyAcc(Math.floor(t / 300) * 300),
    cells,
    today: { events: todays.reduce((a, b) => a + b.eps.reduce((x, y) => x + y, 0) * 300, 0), alerts, incidents: INCIDENTS_BEFORE, confirmed: STATIC.length },
    queue: 24,
    fp: 0.62,
    weeks: makeWeeks(r),
    load: { hour, rows },
    origins: { blocked: COUNTRIES.map((c) => c.blocked), suspicious: COUNTRIES.map((c) => c.suspicious), surge: COUNTRIES.map(() => 0) },
    contained: { "OFF-LT-2231": at(8, 31), "j.morrow": at(11, 49), "oauth-app": at(11, 49) },
    rail: [],
    railSeq: 0,
    drop: null,
    breach: null,
    fired: {},
    scenario: null,
    beats: {},
    archived: [],
    recorded: [],
    runs: 0,
  };
  const seedRail: Omit<RailItem, "id">[] = [
    { status: "normal", t: at(7, 48), title: "Phishing email reported by staff", detail: "MAIL-034 fired. 12 mailboxes cleaned", cell: C(IA, "T1566") },
    { status: "normal", t: at(8, 31), title: "OFF-LT-2231 isolated", detail: "INC-4119 contained in 22 min", incident: "INC-4119" },
    { status: "watch", t: at(9, 52), title: "Unusual service install on ENG-WS-1188", detail: "EDR-301 fired. CASE-8812 opened, high severity", cell: C(LAT, "T1021") },
    { status: "watch", t: at(11, 2), title: "Risky app consent on j.morrow", detail: "CLD-044 fired. INC-4124 opened", incident: "INC-4124", cell: C(CRED, "T1528") },
    { status: "normal", t: at(11, 49), title: "App token revoked for j.morrow", detail: "INC-4124 contained in 47 min", incident: "INC-4124" },
    { status: "watch", t: at(12, 26), title: "Encoded PowerShell on ENG-WS-2207", detail: "EDR-120 fired, engineering workstations", cell: C(EXE, "T1059") },
    { status: "normal", t: at(12, 41), title: "Malware quarantined on OFF-LT-1460", detail: "EDR-131 fired, office laptops", cell: C(EXE, "T1204") },
    { status: "watch", t: at(13, 12), title: "Cryptominer process on CI-BUILD-07", detail: "EDR-520 fired. INC-4126 opened", incident: "INC-4126", cell: C(IMP, "T1496") },
    { status: "watch", t: at(13, 31), title: "Exploit attempt blocked on WEB-DMZ-14", detail: "NDR-030 on the web tier", cell: C(IA, "T1190") },
  ];
  return seedRail.reduce(push, s);
}

/* ---------------------------------------------------------------- rail */

function push(s: Soc, item: Omit<RailItem, "id">): Soc {
  const id = `a${s.railSeq + 1}`;
  return { ...s, railSeq: s.railSeq + 1, rail: [{ ...item, id }, ...s.rail].slice(0, RAIL_N) };
}

const NOTABLE: { sev: Severity; title: string; group: string; cell: number; host: string; rule: string }[] = [
  { sev: "high", title: "Encoded PowerShell on {h}", group: "eng", cell: C(EXE, "T1059"), host: "ENG-WS-", rule: "EDR-120" },
  { sev: "medium", title: "Malware quarantined on {h}", group: "office", cell: C(EXE, "T1204"), host: "OFF-LT-", rule: "EDR-131" },
  { sev: "high", title: "Exploit attempt blocked on {h}", group: "web", cell: C(IA, "T1190"), host: "WEB-DMZ-", rule: "NDR-030" },
  { sev: "medium", title: "Phishing email reported by staff", group: "mail", cell: C(IA, "T1566"), host: "", rule: "MAIL-034" },
  { sev: "medium", title: "Tool download from a new domain on {h}", group: "eng", cell: C(CMD, "T1105"), host: "ENG-WS-", rule: "NDR-150" },
  { sev: "high", title: "Security agent stopped on {h}", group: "office", cell: C(EVA, "T1562"), host: "OFF-LT-", rule: "EDR-160" },
];

/* ---------------------------------------------------------------- stepping */

interface Hit {
  t: number;
  sev: number;
  group: number;
  cell: number;
  manual: boolean;
}

function addSpan(acc: Acc, eps: number[], seconds: number): Acc {
  return { ...acc, epsSum: acc.epsSum.map((v, i) => v + eps[i] * seconds), span: acc.span + seconds };
}

function addHits(acc: Acc, hits: Hit[]): Acc {
  if (!hits.length) return acc;
  const sev = [...acc.sev];
  const groups = [...acc.groups];
  for (const h of hits) {
    sev[h.sev] += 1;
    groups[h.group] += 1;
  }
  return { ...acc, sev, groups };
}

function close(acc: Acc, s: Soc, crit: number): Period {
  const n = acc.span || 1;
  return { t: acc.t, eps: acc.epsSum.map((v) => v / n), sev: acc.sev, groups: acc.groups, queue: s.queue, fp: s.fp, crit };
}

function rollOne(acc: Acc, list: Period[], len: number, cap: number, from: number, to: number, eps: number[], hits: Hit[], s: Soc, crit: number): [Acc, Period[], boolean] {
  const boundary = acc.t + len;
  if (to < boundary) return [addHits(addSpan(acc, eps, to - from), hits), list, false];
  const done = addHits(addSpan(acc, eps, boundary - from), hits.filter((h) => h.t < boundary));
  const next = [...list, close(done, s, crit)].slice(-cap);
  const fresh = addHits(addSpan(emptyAcc(boundary), eps, to - boundary), hits.filter((h) => h.t >= boundary));
  return [fresh, next, true];
}

/** Rolls the minute and the 5-minute accumulators forward over (from, to]. */
function roll(s: Soc, from: number, to: number, eps: number[], hits: Hit[], crit: number): { s: Soc; minuteClosed: boolean; bucketClosed: boolean } {
  const [accMin, minutes, minuteClosed] = rollOne(s.accMin, s.minutes, 60, MINUTES_N, from, to, eps, hits, s, crit);
  const [accBucket, buckets, bucketClosed] = rollOne(s.accBucket, s.buckets, 300, BUCKETS_N, from, to, eps, hits, s, crit);
  return { s: { ...s, accMin, minutes, accBucket, buckets }, minuteClosed, bucketClosed };
}

export function stepSoc(prev: Soc): Soc {
  const r = rng(prev.seed * 100_003 + prev.tick * 7 + 1);
  const scen = prev.scenario;
  const dt = scen ? SCENARIO_DT : LIVE_DT;
  const from = prev.t;
  const t = from + dt;
  let s: Soc = { ...prev, tick: prev.tick + 1, t };

  // A new day resets the day's counters.
  if (Math.floor(t / DAY) > Math.floor(from / DAY)) {
    s = { ...s, cells: CELLS.map(() => 0), today: { events: 0, alerts: 0, incidents: 0, confirmed: 0 } };
  }

  // Background events while no scenario runs: a blind spot on the email feed, then a high case that misses its target.
  if (!scen) s = background(s, from, t, r);

  // Scenario beats that fall in this tick.
  const hits: Hit[] = [];
  let sprayExtra = 0;
  if (scen) {
    const res = runBeats(s, from, t, hits, r);
    s = res.s;
    sprayExtra = res.sprayExtra;
  }

  // Ingestion.
  const eps = epsAt(t, r, s.drop, sprayExtra);
  if (s.drop && t >= s.drop.until) {
    s = push({ ...s, drop: null }, { status: "normal", t, title: `${SOURCES[s.drop.source].name} ingestion restored`, detail: "Detections that need it are working again" });
  }
  const stream = [...s.stream, { t, eps }].slice(-STREAM_N);

  // Background alerts.
  const lambda = ALERTS_PER_MIN * diurnal(t) ** 1.5 * (dt / 60);
  const n = poisson(r, lambda);
  for (let k = 0; k < n; k++) hits.push({ t: from + r() * dt, sev: pickSeverity(r), group: pickGroup(r), cell: pickCell(r), manual: r() < 0.45 });
  if (!scen && r() < dt / 260) {
    const pick = NOTABLE[Math.floor(r() * NOTABLE.length)];
    const host = pick.host ? `${pick.host}${1000 + Math.floor(r() * 3000)}` : "";
    const g = GROUP[pick.group];
    hits.push({ t, sev: SEV_INDEX[pick.sev], group: g, cell: pick.cell, manual: true });
    s = push(s, { status: pick.sev === "high" ? "watch" : "normal", t, title: pick.title.replace("{h}", host), detail: `${pick.rule} fired, ${GROUPS[g].name.toLowerCase()}`, cell: pick.cell });
  }

  const cells = [...s.cells];
  let manual = 0;
  for (const h of hits) {
    if (h.cell >= 0) cells[h.cell] += 1;
    if (h.manual) manual += 1;
  }
  const queue = Math.max(0, s.queue + manual - (s.queue * dt) / QUEUE_TAU + 0.4 * gauss(r));
  const fp = Math.min(0.75, Math.max(0.5, s.fp + (0.62 - s.fp) * 0.004 * dt + 0.0012 * Math.sqrt(dt) * gauss(r) - (scen ? 0.0004 * dt : 0)));
  const events = s.today.events + eps.reduce((a, b) => a + b, 0) * dt;
  s = { ...s, stream, cells, queue, fp, today: { ...s.today, events, alerts: s.today.alerts + hits.length } };

  const crit = incidentsOf(s).filter((i) => i.severity === "critical" && i.closed === null).length;
  const rolled = roll(s, from, t, eps, hits, crit);
  s = rolled.s;

  if (rolled.minuteClosed) s = updateOrigins(s, r);
  if (rolled.bucketClosed || Math.floor(t / 3600) !== s.load.hour) s = updateLoad(s);

  s = record(s);

  if (scen) {
    const tick = scen.tick + 1;
    s = tick >= SCENARIO_TICKS ? endScenario({ ...s, scenario: { ...scen, tick } }) : { ...s, scenario: { ...scen, tick } };
  }
  return s;
}

function background(s: Soc, from: number, t: number, r: () => number): Soc {
  let next = s;
  const dropAt = START_T + 6 * 60;
  if (!next.fired.drop && from < dropAt && t >= dropAt) {
    const factor = 0.34 + 0.04 * r();
    next = { ...next, fired: { ...next.fired, drop: true }, drop: { source: SRC.email, factor, until: t + 270 } };
    next = push(next, {
      status: "watch",
      t,
      title: `Email ingestion down ${Math.round((1 - factor) * 100)}%`,
      detail: "Blind spot. Phishing detections may miss mail until the gateway connector recovers",
    });
  }
  const breachAt = START_T + 12 * 60;
  if (!next.fired.breach && from < breachAt && t >= breachAt) {
    next = { ...next, fired: { ...next.fired, breach: true }, breach: { id: "CASE-8812", since: t } };
    next = push(next, { status: "watch", t, title: "CASE-8812 missed its 4 h response target", detail: "High severity, unusual service install on ENG-WS-1188" });
  }
  if (next.breach && t >= next.breach.since + 6 * 60) {
    next = push({ ...next, breach: null }, { status: "normal", t, title: "CASE-8812 closed", detail: "Approved software, closed after 4 h 6 min" });
  }
  return next;
}

function updateOrigins(s: Soc, r: () => number): Soc {
  const f = diurnal(s.t);
  const surge = s.origins.surge.map((v) => v * 0.82);
  return {
    ...s,
    origins: {
      surge,
      blocked: COUNTRIES.map((c, i) => Math.round(c.blocked * f * (0.88 + 0.24 * r()) + surge[i] * 4)),
      suspicious: COUNTRIES.map((c, i) => Math.round(c.suspicious * f * (0.7 + 0.6 * r()) + surge[i])),
    },
  };
}

/** The first three analysts on shift at a moment. They take the scenario incident. */
function teamAt(t: number): number[] {
  const h = Math.floor(hourOf(t));
  return ANALYSTS.map((a, i) => (onShift(a, h) ? i : -1))
    .filter((i) => i >= 0)
    .slice(0, 3);
}

function responders(s: Soc): number[] {
  if (!s.scenario || s.beats.sprayAlert === undefined) return [];
  return teamAt(s.scenario.t0 + BEAT_MIN.sprayAlert * 60);
}

function updateLoad(s: Soc): Soc {
  const hour = Math.floor(s.t / 3600);
  const team = responders(s);
  const bonus = (a: number) => (team.includes(a) ? [5, 4, 3][team.indexOf(a)] : 0);
  let rows = s.load.rows;
  if (hour !== s.load.hour) {
    const shift = Math.min(24, hour - s.load.hour);
    rows = rows.map((row) => row.slice(shift));
    for (let h = hour - shift + 1; h <= hour; h++) {
      const col = loadColumn(h, h === hour ? bonus : () => 0);
      rows = rows.map((row, a) => [...row, col[a]]);
    }
  } else {
    const col = loadColumn(hour, bonus);
    rows = rows.map((row, a) => [...row.slice(0, -1), col[a]]);
  }
  return { ...s, load: { hour, rows } };
}

/* ---------------------------------------------------------------- scenario */

export function startScenario(prev: Soc): Soc {
  if (prev.scenario) return prev;
  let s = prev;
  // Clear background watch states so the run tells one story.
  if (s.drop) s = push({ ...s, drop: null }, { status: "normal", t: s.t, title: `${SOURCES[s.drop.source].name} ingestion restored`, detail: "Detections that need it are working again" });
  if (s.breach) s = push({ ...s, breach: null }, { status: "normal", t: s.t, title: `${s.breach.id} closed`, detail: "Approved software" });
  const contained = { ...s.contained };
  for (const id of SCENARIO_NODES) delete contained[id];
  const id = `INC-${4127 + s.runs}`;
  return { ...s, fired: { drop: true, breach: true }, scenario: { t0: s.t, tick: 0, id }, beats: {}, contained, runs: s.runs + 1 };
}

/** Stops the run. The attacker stops and the incident is closed, so the floor returns to normal running. */
export function endScenario(s: Soc): Soc {
  if (!s.scenario) return s;
  const inc = scenarioIncident(s);
  const archived = inc ? [...s.archived, { ...inc, closed: s.t, tasks: inc.tasks.map((k) => (k.end === null ? { ...k, end: s.t } : k)) }] : s.archived;
  const origins = { ...s.origins, surge: s.origins.surge.map(() => 0) };
  let next: Soc = { ...s, scenario: null, beats: {}, archived, origins };
  if (inc) next = push(next, { status: "normal", t: s.t, title: `${inc.id} closed`, detail: inc.contained !== null ? `Contained in ${span(inc.contained - inc.detected)}, eradication handed to IT` : "Scenario stopped", incident: inc.id });
  return next;
}

const beatTime = (s: Soc, name: string) => (s.scenario ? s.scenario.t0 + BEAT_MIN[name] * 60 : 0);
const happened = (s: Soc, name: string) => (s.beats[name] ?? -1) >= 0;
const isContained = (s: Soc, id: string) => s.contained[id] !== undefined;

function runBeats(start: Soc, from: number, t: number, hits: Hit[], r: () => number): { s: Soc; sprayExtra: number } {
  let s = start;
  const sc = s.scenario!;
  const inc = sc.id;
  const alert = (n: number, sev: Severity, cell: number, group: string, when: number) => {
    for (let k = 0; k < n; k++) hits.push({ t: Math.min(t - 0.01, Math.max(from, when + k * 0.5)), sev: SEV_INDEX[sev], group: GROUP[group], cell, manual: true });
  };
  const did = (name: string, when: number, ok = true) => {
    s = { ...s, beats: { ...s.beats, [name]: ok ? when : -1 } };
  };
  for (const [name, minute] of BEAT_ORDER) {
    const when = sc.t0 + minute * 60;
    if (s.beats[name] !== undefined || when > t) continue;
    const accountOn = !isContained(s, ACCOUNT);
    switch (name) {
      case "phish":
      case "click":
        did(name, when);
        break;
      case "link":
        did(name, when);
        alert(1, "low", C(IA, "T1566"), "mail", when);
        s = push(s, { status: "normal", t: when, title: "Link to a newly registered domain clicked", detail: "dana.whitlow, Finance. MAIL-021 fired", cell: C(IA, "T1566") });
        break;
      case "spray":
        did(name, when);
        s = { ...s, origins: { ...s.origins, surge: s.origins.surge.map((v, i) => v + ([0, 260, 120, 30, 0, 0, 0, 0, 0, 0, 0, 0][i] ?? 0)) } };
        break;
      case "sprayAlert":
        did(name, when);
        alert(38, "high", C(CRED, "T1110"), "fin", when);
        s = push(s, { status: "watch", t: when, title: "Failed sign-in burst on 38 Finance accounts", detail: `1,240 failures in 3 min from hosting providers. ${inc} opened`, incident: inc, cell: C(CRED, "T1110") });
        s = { ...s, today: { ...s.today, incidents: s.today.incidents + 1 } };
        break;
      case "mfa":
        did(name, when);
        alert(12, "medium", C(CRED, "T1621"), "fin", when);
        break;
      case "travel":
        if (!accountOn) {
          did(name, when, false);
          s = push(s, { status: "normal", t: when, title: "Sign-in blocked for dana.whitlow", detail: "The account is disabled", incident: inc });
          break;
        }
        did(name, when);
        alert(1, "critical", C(IA, "T1078"), "fin", when);
        s = push(s, {
          status: "critical",
          t: when,
          title: "Impossible travel sign-in for dana.whitlow",
          detail: "Amsterdam hosting provider, 14 min after a Chicago sign-in. MFA push approved",
          incident: inc,
          cell: C(IA, "T1078"),
        });
        break;
      case "vpn":
        if (!accountOn || !happened(s, "travel")) {
          did(name, when, false);
          break;
        }
        did(name, when);
        alert(1, "medium", C(IA, "T1133"), "fin", when);
        break;
      case "rdpAlert":
        if (!happened(s, "vpn")) break;
        did(name, when);
        alert(1, "high", C(LAT, "T1021"), "fin", when);
        s = push(s, { status: "watch", t: when, title: "RDP from the VPN pool to FIN-LT-0412", detail: "NDR-312 fired. Session as dana.whitlow", incident: inc, cell: C(LAT, "T1021") });
        break;
      case "confirm":
        if (!s.beats.sprayAlert) break;
        did(name, when);
        s = { ...s, today: { ...s.today, confirmed: s.today.confirmed + 1 } };
        s = push(s, { status: "critical", t: when, title: `${inc} confirmed as a true positive`, detail: "Credential theft in Finance. Severity raised to Critical", incident: inc });
        break;
      case "dump":
      case "smb":
      case "scan":
      case "jmp":
      case "archive":
      case "exfil": {
        const needs: Record<string, [string, string][]> = {
          dump: [["vpn", LAPTOP]],
          smb: [["dump", LAPTOP]],
          scan: [["smb", FILES]],
          jmp: [["smb", FILES]],
          archive: [["smb", FILES]],
          exfil: [["archive", FILES]],
        };
        const ok = needs[name].every(([beat, host]) => happened(s, beat) && !isContained(s, host)) && (name !== "smb" || accountOn);
        did(name, when, ok);
        if (!ok) {
          if (needs[name].every(([beat]) => happened(s, beat))) s = push(s, { status: "normal", t: when, title: "Attacker step blocked", detail: `${name === "dump" ? LAPTOP : FILES} is isolated`, incident: inc });
          break;
        }
        if (name === "jmp") {
          alert(1, "medium", C(LAT, "T1021"), "files", when);
          s = push(s, { status: "normal", t: when, title: "RDP to JMP-03 refused", detail: "The jump host needs a hardware key", incident: inc, cell: C(LAT, "T1021") });
        }
        if (name === "exfil") {
          alert(1, "critical", C(EXF, "T1567"), "files", when);
          s = push(s, { status: "critical", t: when, title: "Upload to cloud storage blocked", detail: "2.3 GB from FS-FIN-02. NDR-402 fired", incident: inc, cell: C(EXF, "T1567") });
        }
        break;
      }
      case "dumpAlert":
        if (!happened(s, "dump")) break;
        did(name, when);
        alert(2, "high", C(CRED, "T1003"), "fin", when);
        s = push(s, { status: "watch", t: when, title: "LSASS memory read on FIN-LT-0412", detail: "EDR-214 fired. Admin credentials at risk", incident: inc, cell: C(CRED, "T1003") });
        break;
      case "smbAlert":
        if (!happened(s, "smb")) break;
        did(name, when);
        alert(3, "high", C(LAT, "T1021"), "files", when);
        s = push(s, { status: "watch", t: when, title: "Remote service created on FS-FIN-02", detail: "EDR-301 fired. The copied tool itself went unseen", incident: inc, cell: C(LAT, "T1021") });
        break;
      case "scanAlert":
        if (!happened(s, "scan")) break;
        did(name, when);
        alert(2, "medium", C(DISC, "T1046"), "files", when);
        s = push(s, { status: "watch", t: when, title: "Internal port scan from FS-FIN-02", detail: "NDR-205 fired. JMP-03 and SQL-PAY-01 probed", incident: inc, cell: C(DISC, "T1046") });
        break;
      case "archiveAlert":
        if (!happened(s, "archive")) break;
        did(name, when);
        alert(1, "high", C(COLL, "T1560"), "files", when);
        s = push(s, { status: "watch", t: when, title: "2.3 GB archive created on FS-FIN-02", detail: "EDR-410 fired. Payroll exports", incident: inc, cell: C(COLL, "T1560") });
        break;
      case "inbox":
        did(name, when, accountOn);
        break;
      case "inboxAlert":
        if (!happened(s, "inbox")) break;
        did(name, when);
        alert(1, "medium", C(COLL, "T1114"), "mail", when);
        s = push(s, { status: "watch", t: when, title: "New inbox forwarding rule on dana.whitlow", detail: "MAIL-066 fired. Payroll mail sent to an outside address", incident: inc, cell: C(COLL, "T1114") });
        break;
      case "isoLaptop":
        did(name, when);
        if (happened(s, "vpn") && !isContained(s, LAPTOP)) s = containAt(s, LAPTOP, when, ownerOf(s));
        break;
      case "isoFiles":
        did(name, when);
        if (happened(s, "smb") && !isContained(s, FILES)) s = containAt(s, FILES, when, ownerOf(s));
        break;
      case "disable":
        did(name, when);
        if (!isContained(s, ACCOUNT)) s = containAt(s, ACCOUNT, when, ownerOf(s));
        break;
    }
  }
  const sinceSpray = s.beats.spray !== undefined ? t - beatTime(s, "spray") : -1;
  return { s, sprayExtra: sinceSpray >= 0 && sinceSpray < 200 ? 0.12 * r() + 0.1 : 0 };
}

function ownerOf(s: Soc): string {
  const team = responders(s);
  return team.length ? ANALYSTS[team[0]].name : "The on-call analyst";
}

const ACTION_WORD: Record<NodeKind, string> = { host: "isolated", account: "disabled", external: "blocked" };

function containAt(s: Soc, id: string, when: number, who: string): Soc {
  const node = incidentsOf(s)
    .flatMap((i) => i.nodes)
    .find((n) => n.id === id);
  const word = node ? ACTION_WORD[node.kind] : "contained";
  const next = { ...s, contained: { ...s.contained, [id]: when } };
  const inc = incidentsOf(next).find((i) => i.nodes.some((n) => n.id === id));
  return push(next, { status: "normal", t: when, title: `${id} ${word}`, detail: `${who}${node?.kind === "account" ? ", sessions revoked" : ""}`, incident: inc?.id });
}

/** A one-click containment action from the dashboard. */
export function contain(s: Soc, id: string): Soc {
  if (isContained(s, id)) return s;
  return record(containAt(s, id, s.t, "You, from this dashboard"));
}

/** Writes a newly contained incident into this week's response times, once. */
function record(s: Soc): Soc {
  let next = s;
  for (const inc of incidentsOf(s)) {
    if (inc.contained === null || next.recorded.includes(inc.id) || STATIC.some((x) => x.id === inc.id && x.contained !== null)) continue;
    const sev: SlaSeverity = inc.severity === "low" ? "medium" : inc.severity;
    const weeks = [...next.weeks];
    const w = { ...weeks[weeks.length - 1] };
    const n = w.n[sev];
    w.n = { ...w.n, [sev]: n + 1 };
    w.mttd = { ...w.mttd, [sev]: (w.mttd[sev] * n + (inc.detected - inc.start) / 60) / (n + 1) };
    w.mttr = { ...w.mttr, [sev]: (w.mttr[sev] * n + (inc.contained - inc.detected) / 60) / (n + 1) };
    weeks[weeks.length - 1] = w;
    next = { ...next, weeks, recorded: [...next.recorded, inc.id] };
    next = push(next, {
      status: "normal",
      t: inc.contained,
      title: `${inc.id} contained in ${span(inc.contained - inc.detected)}`,
      detail: inc.contained - inc.detected <= SLA.respond[sev] * 60 ? "Inside the response target" : "Outside the response target",
      incident: inc.id,
    });
  }
  return next;
}

/** The scenario incident as the SOC sees it at this moment, built from the beats that happened. */
function scenarioIncident(s: Soc): Incident | null {
  const sc = s.scenario;
  if (!sc || s.beats.sprayAlert === undefined) return null;
  const T = (name: string) => sc.t0 + BEAT_MIN[name] * 60;
  const b = (name: string) => happened(s, name);
  const until = (...ids: string[]) => {
    const times = ids.map((id) => s.contained[id]).filter((v) => v !== undefined);
    return times.length ? Math.min(...times) : null;
  };
  const rows = ["Initial access", "Credential access", "Lateral movement", "Discovery", "Collection", "Exfiltration", "Response"];
  const tasks: Task[] = [
    { row: "Initial access", label: "Phishing email to 42 Finance staff", start: T("phish"), end: T("click"), detected: T("link"), cell: C(IA, "T1566") },
    { row: "Credential access", label: "Password spray and MFA push spam", start: T("spray"), end: T("travel"), detected: T("sprayAlert"), cell: C(CRED, "T1110") },
  ];
  const cells = [C(IA, "T1566"), C(CRED, "T1110"), C(CRED, "T1621")];
  const nodes: GNode[] = [];
  const links: GLink[] = [];
  const disabled = until(ACCOUNT);
  if (b("travel")) {
    tasks.push({ row: "Initial access", label: "Signed in as dana.whitlow", start: T("travel"), end: disabled, detected: T("travel"), cell: C(IA, "T1078") });
    cells.push(C(IA, "T1078"));
    nodes.push(
      { id: "ams-host", label: "Amsterdam host", kind: "external", role: "compromised", note: "Hosting provider", x: 14, y: 18, nx: 18, ny: 16 },
      { id: ACCOUNT, label: ACCOUNT, kind: "account", role: "compromised", note: "Password stolen", x: 50, y: 18, nx: 50, ny: 16 },
    );
    links.push({ from: "ams-host", to: ACCOUNT, label: "Impossible travel sign-in" });
  }
  if (b("vpn")) {
    tasks.push({ row: "Lateral movement", label: "RDP to FIN-LT-0412", start: T("vpn"), end: until(LAPTOP, ACCOUNT), detected: b("rdpAlert") ? T("rdpAlert") : null, cell: C(LAT, "T1021") });
    cells.push(C(IA, "T1133"), C(LAT, "T1021"));
    nodes.push(
      { id: "VPN-GW-02", label: "VPN-GW-02", kind: "host", role: "touched", note: "Entry point", x: 86, y: 18, nx: 82, ny: 16 },
      { id: LAPTOP, label: LAPTOP, kind: "host", role: "compromised", note: "Remote desktop", x: 86, y: 52, nx: 82, ny: 52 },
    );
    links.push({ from: ACCOUNT, to: "VPN-GW-02", label: "VPN session" }, { from: "VPN-GW-02", to: LAPTOP, label: "RDP" });
  }
  if (b("dump")) {
    tasks.push({ row: "Credential access", label: "LSASS dump on FIN-LT-0412", start: T("dump"), end: T("dump") + 90, detected: b("dumpAlert") ? T("dumpAlert") : null, cell: C(CRED, "T1003") });
    cells.push(C(CRED, "T1003"));
  }
  if (b("smb")) {
    tasks.push(
      { row: "Lateral movement", label: "SMB to FS-FIN-02", start: T("smb"), end: until(FILES), detected: b("smbAlert") ? T("smbAlert") : null, cell: C(LAT, "T1021") },
      { row: "Lateral movement", label: "Tool copied, not detected", start: T("smb"), end: T("smb") + 60, detected: null, cell: C(LAT, "T1570") },
    );
    cells.push(C(LAT, "T1570"));
    nodes.push({ id: FILES, label: FILES, kind: "host", role: "compromised", note: "Admin share", x: 50, y: 52, nx: 50, ny: 52 });
    links.push({ from: LAPTOP, to: FILES, label: "SMB with stolen admin password" });
  }
  if (b("scan")) {
    tasks.push({ row: "Discovery", label: "Port scan from FS-FIN-02", start: T("scan"), end: T("scan") + 240, detected: b("scanAlert") ? T("scanAlert") : null, cell: C(DISC, "T1046") });
    cells.push(C(DISC, "T1046"), C(DISC, "T1018"));
    nodes.push(
      { id: "JMP-03", label: "JMP-03", kind: "host", role: "touched", note: "Probed", x: 14, y: 52, nx: 18, ny: 52 },
      { id: "SQL-PAY-01", label: "SQL-PAY-01", kind: "host", role: "touched", note: "Probed", x: 50, y: 86, nx: 50, ny: 88 },
    );
    links.push({ from: FILES, to: "SQL-PAY-01", label: "Port scan" }, { from: FILES, to: "JMP-03", label: "Port scan" });
  }
  if (b("jmp")) {
    tasks.push({ row: "Lateral movement", label: "RDP to JMP-03, refused", start: T("jmp"), end: T("jmp") + 45, detected: T("jmp"), cell: C(LAT, "T1021") });
    const j = nodes.find((n) => n.id === "JMP-03");
    if (j) {
      j.role = "blocked";
      j.note = "RDP refused";
    }
    const l = links.find((x) => x.to === "JMP-03");
    if (l) {
      l.label = "RDP refused";
      l.blocked = true;
    }
  }
  if (b("archive")) {
    tasks.push({ row: "Collection", label: "2.3 GB of payroll files archived", start: T("archive"), end: T("archive") + 180, detected: b("archiveAlert") ? T("archiveAlert") : null, cell: C(COLL, "T1560") });
    cells.push(C(COLL, "T1560"), C(COLL, "T1074"));
  }
  if (b("exfil")) {
    tasks.push({ row: "Exfiltration", label: "Upload to cloud storage, blocked", start: T("exfil"), end: T("exfil") + 60, detected: T("exfil"), cell: C(EXF, "T1567") });
    cells.push(C(EXF, "T1567"));
  }
  if (b("inbox")) {
    tasks.push({ row: "Collection", label: "Inbox forwarding rule", start: T("inbox"), end: disabled, detected: b("inboxAlert") ? T("inboxAlert") : null, cell: C(COLL, "T1114") });
    cells.push(C(COLL, "T1114"));
  }
  const confirmed = b("confirm") ? T("confirm") : null;
  const marks: Mark[] = [];
  if (confirmed !== null) marks.push({ t: confirmed, label: "Confirmed", kind: "confirm" });
  for (const id of [LAPTOP, FILES, ACCOUNT]) {
    if (s.contained[id] !== undefined && nodes.some((n) => n.id === id)) marks.push({ t: s.contained[id], label: `${id} ${id === ACCOUNT ? "disabled" : "isolated"}`, kind: "contain" });
  }
  const compromised = nodes.filter((n) => n.role === "compromised" && n.kind !== "external");
  const done = compromised.length > 0 && compromised.every((n) => isContained(s, n.id)) && isContained(s, ACCOUNT);
  const contained = done ? Math.max(...compromised.map((n) => s.contained[n.id])) : !b("travel") && isContained(s, ACCOUNT) ? s.contained[ACCOUNT] : null;
  const detected = T("sprayAlert");
  const team = teamAt(detected);
  return {
    id: sc.id,
    title: "Credential theft in Finance",
    severity: b("travel") ? "critical" : "high",
    start: T("click"),
    detected,
    confirmed,
    contained,
    closed: null,
    owner: team.length ? ANALYSTS[team[0]].name : "Priya N.",
    rows,
    tasks,
    marks,
    nodes,
    links,
    cells,
    scenario: true,
  };
}

/** Every incident of the day, oldest first. Open static incidents pick up containment done from the dashboard. */
export function incidentsOf(s: Soc): Incident[] {
  const live = STATIC.map((inc) => {
    if (inc.contained !== null) return inc;
    const hosts = inc.nodes.filter((n) => n.role === "compromised" && n.kind !== "external");
    const done = hosts.length > 0 && hosts.every((n) => isContained(s, n.id));
    if (!done) return inc;
    const when = Math.max(...hosts.map((n) => s.contained[n.id]));
    return {
      ...inc,
      contained: when,
      tasks: inc.tasks.map((k) => (k.end === null ? { ...k, end: when } : k)),
      marks: [...inc.marks, ...hosts.map((n) => ({ t: s.contained[n.id], label: `${n.id} ${ACTION_WORD[n.kind]}`, kind: "contain" as const }))],
    };
  });
  const sc = s.scenario ? scenarioIncident(s) : null;
  return [...live, ...s.archived, ...(sc ? [sc] : [])];
}

/* ---------------------------------------------------------------- readings */

export function lastPoint(s: Soc): Point {
  return s.stream[s.stream.length - 1];
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function epsTotal(p: { eps: number[] }): number {
  return sum(p.eps);
}

/** Expected rate of each source at this time of day, before any outage. */
function expectedEps(t: number): number[] {
  const f = diurnal(t);
  return SOURCES.map((src) => src.base * f);
}

/** Share of its expected rate that each source is delivering right now. */
export function sourceHealth(s: Soc): number[] {
  const exp = expectedEps(s.t);
  return lastPoint(s).eps.map((v, i) => v / exp[i]);
}

export function alertsLastHour(s: Soc): number {
  return sum(s.minutes.map((m) => sum(m.sev)));
}

export function alertsHourBefore(s: Soc): number {
  return sum(s.buckets.slice(-24, -12).map((b) => sum(b.sev)));
}

export function groupsLastHour(s: Soc): number[] {
  return GROUPS.map((_, g) => sum(s.minutes.map((m) => m.groups[g])) + s.accMin.groups[g]);
}

export function thisWeek(s: Soc): Week {
  return s.weeks[s.weeks.length - 1];
}

/** Mean of high and critical cases this week, weighted by count. */
export function weekMean(w: Week, key: "mttd" | "mttr"): number {
  const n = w.n.critical + w.n.high;
  return n ? (w[key].critical * w.n.critical + w[key].high * w.n.high) / n : 0;
}

export interface Headline {
  status: Status;
  title: string;
  detail: string;
}

export function headline(s: Soc): Headline {
  const incs = incidentsOf(s);
  const hot = incs.find((i) => i.severity === "critical" && i.confirmed !== null && i.contained === null && i.closed === null);
  if (hot) return { status: "critical", title: `${hot.id} confirmed, ${hot.title.charAt(0).toLowerCase()}${hot.title.slice(1)}`, detail: `Open ${span(s.t - hot.detected)}. Owner ${hot.owner}` };
  const health = sourceHealth(s);
  const blind = health.findIndex((h) => h < DROP_WATCH);
  if (blind >= 0) return { status: "watch", title: `Blind spot, ${SOURCES[blind].name.toLowerCase()} ingestion down ${Math.round((1 - health[blind]) * 100)}%`, detail: "Detections that rely on it may miss activity" };
  if (s.breach) return { status: "watch", title: `${s.breach.id} missed its response target`, detail: "High severity case open past 4 h" };
  const contained = incs.find((i) => i.severity === "critical" && i.contained !== null && i.closed === null);
  if (contained) return { status: "watch", title: `${contained.id} contained, investigation open`, detail: `Contained in ${span(contained.contained! - contained.detected)}` };
  const pending = incs.find((i) => i.severity === "critical" && i.closed === null);
  if (pending) return { status: "watch", title: `${pending.id} under triage`, detail: "Waiting for an analyst to confirm it" };
  const open = incs.filter((i) => i.closed === null && i.contained === null).length;
  return { status: "normal", title: "No confirmed critical incidents", detail: open === 0 ? "No open incidents" : open === 1 ? "1 open incident under investigation" : `${open} open incidents under investigation` };
}

/** Priority-technique coverage, overall and by tactic. Static for the day: detections change through change control. */
export const COVERAGE = coverage();

function coverage(): { overall: number; all: number; byTactic: number[] } {
  const ids = Object.keys(PROFILE);
  const prio = ids.filter((id) => PROFILE[id].priority);
  const overall = (100 * prio.filter((id) => PROFILE[id].covered).length) / prio.length;
  const all = (100 * ids.filter((id) => PROFILE[id].covered).length) / ids.length;
  const byTactic: number[] = [];
  for (let ti = 0; ti < 14; ti++) {
    const cells = CELLS.filter((c) => c.tactic === ti && PROFILE[c.id].priority);
    byTactic.push(cells.length ? (100 * cells.filter((c) => PROFILE[c.id].covered).length) / cells.length : 0);
  }
  return { overall, all, byTactic };
}

/** Funnel counts for today. */
export function funnel(s: Soc): { events: number; alerts: number; triaged: number; incidents: number; confirmed: number } {
  return {
    events: s.today.events,
    alerts: s.today.alerts,
    triaged: Math.max(0, s.today.alerts - Math.round(s.queue)),
    incidents: s.today.incidents,
    confirmed: s.today.confirmed,
  };
}

