import { rng } from "@/lib/data";

/**
 * Flight control for an eight-person crew on the way to Mars.
 *
 * The ship model runs on the true present. Earth only sees it one light time
 * later, so the screen shows `frames[0]`, the oldest frame, as telemetry.
 * Orders leave Earth now and reach the ship one light time later, which means
 * the director sees their effect two light times after sending them.
 */

export const TICK_MS = 500;
/** Mission seconds per tick. */
export const DT = 30;
export const HISTORY = 120;
const SPARK = 40;
export const ARRIVAL_DAY = 210;
export const RESERVE_DAYS = 30;
export const CAREER_LIMIT = 600;
export const CO2_CAUTION = 4000;
export const CO2_ALARM = 5300;
export const RAD_ALARM = 1000;
export const MILESTONES: { day: number; name: string }[] = [
  { day: 1, name: "Earth departure burn" },
  { day: 12, name: "Course correction 1" },
  { day: 60, name: "Course correction 2" },
  { day: 118, name: "Course correction 3" },
  { day: 151, name: "Course correction 4" },
  { day: 196, name: "Course correction 5" },
  { day: 210, name: "Mars orbit insertion" },
];

const DAY = 86400;
const START = 142 * DAY + 9 * 3600;
const AU_SECONDS = 499.005;
const GCR = 72;

const ONSET = 110;
const RISE = 8;
const DECAY = 40;
const PEAK = 50000;
const SETUP = 30;
const CONFIRM = 4;
const SHELTER_P = 0.1;
const SHELTER_G = 0.85;
/** Organ dose sits a little under the habitat monitor reading because the body shields itself. */
const BODY = 0.96;
const REPAIR = 200;
const REPAIR_START = 6;
const CANISTER_TICKS = 40;
const CANISTERS = 24;
const REPAIR_CREW = [2, 6];

type Scenario = "nominal" | "storm" | "scrubber";
export type Choice = "shelter" | "hold" | "canisters" | "rest";
export type Tone = "ok" | "warn" | "bad" | "info";
export type Activity =
  | "Sleep"
  | "Work"
  | "Meal"
  | "Exercise"
  | "Off duty"
  | "Light duty"
  | "Scrubber repair"
  | "Building shelter"
  | "Storm shelter";

export interface CrewDef {
  name: string;
  role: string;
  post: string;
  hr: number;
  spo2: number;
  prior: number;
  mission: number;
  sleep: number;
  night: boolean;
  gym: number;
  shield: number;
}

export const CREW: CrewDef[] = [
  { name: "Mara Lindqvist", role: "Commander", post: "Flight deck", hr: 63, spo2: 98.2, prior: 168, mission: 247, sleep: 7.1, night: false, gym: 9, shield: 1.0 },
  { name: "Tomas Reyes", role: "Pilot", post: "Flight deck", hr: 60, spo2: 98.6, prior: 92, mission: 249, sleep: 6.8, night: false, gym: 15, shield: 1.01 },
  { name: "Aiko Brandt", role: "Flight engineer", post: "Engineering bay", hr: 66, spo2: 97.9, prior: 121, mission: 256, sleep: 7.4, night: false, gym: 13.5, shield: 1.04 },
  { name: "Kwame Osei", role: "Flight surgeon", post: "Medical bay", hr: 58, spo2: 98.4, prior: 0, mission: 244, sleep: 7.6, night: false, gym: 10.5, shield: 0.97 },
  { name: "Lena Vasquez", role: "Geologist", post: "Lab", hr: 67, spo2: 98.1, prior: 0, mission: 251, sleep: 7.9, night: true, gym: 20, shield: 1.02 },
  { name: "Ravi Menon", role: "Biologist", post: "Lab", hr: 64, spo2: 97.6, prior: 45, mission: 250, sleep: 6.9, night: false, gym: 9, shield: 1.02 },
  { name: "Noor Haddad", role: "Systems engineer", post: "Engineering bay", hr: 62, spo2: 98.3, prior: 64, mission: 258, sleep: 7.2, night: true, gym: 2, shield: 1.05 },
  { name: "Jonah Whitfield", role: "Payload specialist", post: "Lab", hr: 69, spo2: 97.8, prior: 30, mission: 246, sleep: 5.1, night: false, gym: 16.5, shield: 0.98 },
];

const EFFORT: Record<Activity, { hr: number; co2: number; kw: number }> = {
  Sleep: { hr: 0.86, co2: 0.6, kw: 0.05 },
  Work: { hr: 1.12, co2: 1.0, kw: 0.35 },
  Meal: { hr: 1.16, co2: 1.0, kw: 0.1 },
  Exercise: { hr: 2.1, co2: 2.8, kw: 0.45 },
  "Off duty": { hr: 1.06, co2: 0.9, kw: 0.15 },
  "Light duty": { hr: 0.98, co2: 0.5, kw: 0.15 },
  "Scrubber repair": { hr: 1.36, co2: 1.3, kw: 0.6 },
  "Building shelter": { hr: 1.45, co2: 1.5, kw: 0.1 },
  "Storm shelter": { hr: 1.2, co2: 0.95, kw: 0.05 },
};

type Block = [number, number, Activity];
const DAY_SHIFT: Block[] = [
  [0, 7, "Sleep"],
  [7, 8, "Meal"],
  [8, 12, "Work"],
  [12, 13, "Meal"],
  [13, 18, "Work"],
  [18, 19, "Meal"],
  [19, 23, "Off duty"],
  [23, 24, "Sleep"],
];
const NIGHT_SHIFT: Block[] = [
  [0, 1, "Meal"],
  [1, 7, "Work"],
  [7, 8, "Off duty"],
  [8, 16, "Sleep"],
  [16, 17, "Meal"],
  [17, 24, "Work"],
];

export interface Vitals {
  hr: number;
  spo2: number;
  hrHist: number[];
  /** Dose rate this person receives, µSv/h. */
  rate: number;
  /** mSv since midnight. */
  today: number;
  /** mSv since launch. */
  mission: number;
  /** mSv from the current solar event. */
  event: number;
  activity: Activity;
  /** Hour of day the activity ends, or null when it lasts until further notice. */
  until: number | null;
}

interface ShipEvent {
  tick: number;
  text: string;
  tone: Tone;
}

export interface Ship {
  tick: number;
  crew: Vitals[];
  co2: number;
  ppo2: number;
  kpa: number;
  temp: number;
  rh: number;
  gcr: number;
  proton: number;
  gen: number;
  load: number;
  battery: number;
  o2: number;
  water: number;
  food: number;
  n2: number;
  canisters: number;
  scrubber: boolean;
  backup: boolean;
  rest: boolean;
  fault: number | null;
  shelterStart: number | null;
  shelterBy: "order" | "alarm" | null;
  alarm: number | null;
  allClear: number | null;
  arrayLoss: number;
  events: ShipEvent[];
}

export interface Sample {
  tick: number;
  co2: number;
  habitat: number;
  crew: number;
  gen: number;
  load: number;
}

interface Order {
  choice: Choice;
  sent: number;
  arrive: number;
}

export interface Message {
  id: string;
  dir: "up" | "down";
  title: string;
  kind: "order" | "routine" | "reply";
  sent: number;
  arrive: number;
  /** Earliest moment an answer can be back where the message started. */
  reply: number;
}

export interface LogEntry {
  tick: number;
  text: string;
  tone: Tone;
  from: "Ground" | "Ship";
}

export interface Projection {
  choice: Choice;
  /** Average event dose per person, mSv. */
  dose: number;
  shelterHours: number;
  peakCo2: number;
  canisters: number;
  /** For the storm: true when the shelter is built before the protons arrive. */
  inTime: boolean;
}

export interface Mission {
  seed: number;
  tick: number;
  lag: number;
  frames: Ship[];
  history: Sample[];
  scenario: Scenario;
  started: number | null;
  onset: number | null;
  choice: Choice | null;
  chosenAt: number | null;
  orders: Order[];
  messages: Message[];
  log: LogEntry[];
  outlook: Projection[] | null;
  /** Highest cabin CO2 telemetry has shown since the scenario started. */
  peak: number;
  /** The outlook when the scenario started, kept for the comparison afterwards. */
  initial: Projection[] | null;
}

interface Env {
  onset: number | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mod = (n: number, m: number) => ((n % m) + m) % m;

function push<T>(list: T[], item: T, cap: number): T[] {
  const next = list.length >= cap ? list.slice(list.length - cap + 1) : list.slice();
  next.push(item);
  return next;
}

/** Mission day, with the fraction of the day, at a tick. */
export const dayOf = (tick: number) => (START + tick * DT) / DAY;
const hourOf = (tick: number) => mod(START + tick * DT, DAY) / 3600;

/** Distance from Earth in AU on a mission day. */
export function distanceAu(day: number): number {
  if (day > ARRIVAL_DAY) return 1.55 + (day - ARRIVAL_DAY) * 0.006;
  const x = clamp(day / ARRIVAL_DAY, 0, 1);
  return Math.max(0.003, 1.55 * Math.pow(Math.sin((x * Math.PI) / 2), 1.2));
}

/** One-way light time in seconds on a mission day. */
export const lightSeconds = (day: number) => distanceAu(day) * AU_SECONDS;

/** "09:14:30" for a tick. */
export function clock(tick: number, seconds = false): string {
  const t = mod(START + tick * DT, DAY);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const hm = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return seconds ? `${hm}:${String(s).padStart(2, "0")}` : hm;
}

/** "10:59" minutes and seconds for a span in mission seconds. */
export function span(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} min`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/** Hour of day as "10:30". */
export function hhmm(hour: number): string {
  const h = Math.floor(mod(hour, 24));
  const m = Math.round((mod(hour, 24) - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** The planned activity for a crew member at an hour of the day. */
function planned(def: CrewDef, hour: number): { activity: Activity; until: number } {
  if (hour >= def.gym && hour < def.gym + 1.5) return { activity: "Exercise", until: def.gym + 1.5 };
  const blocks = def.night ? NIGHT_SHIFT : DAY_SHIFT;
  const block = blocks.find(([s, e]) => hour >= s && hour < e) ?? blocks[0];
  let until = block[1];
  if (def.gym > hour && def.gym < until) until = def.gym;
  if (until === 24 && blocks[0][2] === block[2]) until = 24 + blocks[0][1];
  return { activity: block[2], until };
}

export function placeOf(def: CrewDef, activity: Activity): string {
  switch (activity) {
    case "Sleep":
      return "Crew quarters";
    case "Meal":
      return "Galley";
    case "Exercise":
      return "Gym";
    case "Off duty":
    case "Light duty":
      return "Hab deck";
    case "Scrubber repair":
      return "Engineering bay";
    case "Building shelter":
    case "Storm shelter":
      return "Storm shelter";
    default:
      return def.post;
  }
}

/** Extra dose rate from solar protons inside the habitat, µSv/h. */
function protonAt(tick: number, onset: number | null): number {
  if (onset === null || tick < onset) return 0;
  const k = tick - onset;
  if (k < RISE) return PEAK * (k / RISE) ** 2;
  return PEAK * Math.exp(-(k - RISE) / DECAY);
}

/** Kilograms per day each consumable is drawn down at right now. */
export function supplyUse(s: Ship): { o2: number; water: number; food: number; n2: number } {
  return {
    o2: 6.72 * (s.scrubber ? 0.38 : 1),
    water: 28.8 * (1 - (s.scrubber ? 0.86 : 0.8)),
    food: 14,
    n2: 0.85,
  };
}

const inShelter = (v: Vitals) => v.activity === "Storm shelter" || v.activity === "Building shelter";

function stepShip(s: Ship, orders: Order[], env: Env, lite = false): Ship {
  const tick = s.tick + 1;
  const r = rng(mod(tick * 7919 + 104729, 4294967296));
  const n = () => r() * 2 - 1;
  const ev: ShipEvent[] = [];
  const note = (text: string, tone: Tone) => ev.push({ tick, text, tone });
  let { scrubber, backup, rest, shelterStart, shelterBy, alarm, allClear, canisters, arrayLoss } = s;
  const { fault } = s;

  for (const o of orders) {
    if (o.arrive !== tick) continue;
    if (o.choice === "shelter" && shelterStart === null && allClear === null) {
      shelterStart = tick;
      shelterBy = "order";
      note("Shelter order received, crew building the shelter", "info");
    } else if (o.choice === "hold" && allClear === null) {
      note("Hold order received, crew at stations until the alarm", "info");
    } else if (o.choice === "canisters" && !scrubber && !backup) {
      backup = true;
      note("Crew switched to backup CO2 canisters", "info");
    } else if (o.choice === "rest" && !scrubber) {
      rest = true;
      note("Crew cut exertion, exercise cancelled", "info");
    }
  }

  const proton = protonAt(tick, env.onset);
  const gcr = GCR * (1 + 0.04 * Math.sin(tick / 23) + 0.03 * n());
  const habitat = gcr + proton;
  if (env.onset !== null && alarm === null && habitat > RAD_ALARM) {
    alarm = tick;
    note("Radiation alarm on board", "bad");
  }
  if (alarm !== null && shelterStart === null && allClear === null && tick >= alarm + CONFIRM) {
    shelterStart = tick;
    shelterBy = "alarm";
    note("Commander sends the crew to build the shelter", "warn");
  }
  if (shelterStart !== null && allClear === null && tick === shelterStart + SETUP) note("Crew sealed in the storm shelter", "info");
  if (env.onset !== null && allClear === null && tick > env.onset + RISE && proton < 300) {
    allClear = tick;
    note(shelterStart === null ? "Proton storm over" : "All clear, crew back at stations", "ok");
  }
  if (proton > 5000) arrayLoss = Math.min(0.03, arrayLoss + 0.00012);
  const sheltering = shelterStart !== null && allClear === null && tick >= shelterStart;
  const sealed = sheltering && shelterStart !== null && tick >= shelterStart + SETUP;

  if (fault !== null && !scrubber && tick >= fault + REPAIR) {
    scrubber = true;
    backup = false;
    rest = false;
    note("Primary CO2 scrubber repaired", "ok");
  }
  const repairing = fault !== null && !scrubber && tick >= fault + REPAIR_START;

  const hour = hourOf(tick);
  const newDay = Math.floor(dayOf(tick)) !== Math.floor(dayOf(s.tick));
  const co2Effect = Math.max(0, s.co2 - 3500) / 250;
  const crew = s.crew.map((v, i): Vitals => {
    const def = CREW[i];
    const plan = planned(def, hour);
    let activity: Activity = plan.activity;
    let until: number | null = plan.until;
    if (sheltering) {
      activity = sealed ? "Storm shelter" : "Building shelter";
      until = null;
    } else if (repairing && REPAIR_CREW.includes(i)) {
      activity = "Scrubber repair";
      until = null;
    } else if (rest && (activity === "Exercise" || activity === "Work")) {
      activity = "Light duty";
    }
    const target = def.hr * EFFORT[activity].hr + co2Effect;
    const hr = v.hr + (target - v.hr) * 0.22 + n() * 1.6;
    const spo2Target = def.spo2 - (activity === "Exercise" ? 1.3 : 0) - (s.co2 > CO2_ALARM ? 0.7 : 0);
    const spo2 = Math.min(99.9, v.spo2 + (spo2Target - v.spo2) * 0.25 + n() * 0.15);
    const body = def.shield * BODY;
    const rate = body * (sealed ? gcr * SHELTER_G + proton * SHELTER_P : habitat);
    const dose = (rate * DT) / 3.6e6;
    const eventDose = (body * (sealed ? proton * SHELTER_P : proton) * DT) / 3.6e6;
    return {
      hr,
      spo2,
      hrHist: lite ? v.hrHist : push(v.hrHist, hr, SPARK),
      rate,
      today: newDay ? dose : v.today + dose,
      mission: v.mission + dose,
      event: v.event + eventDose,
      activity,
      until,
    };
  });

  const production = crew.reduce((a, v) => a + EFFORT[v.activity].co2, 0) * 2.3;
  const removal = (scrubber ? 0.0078 : 0) + (backup ? 0.011 : 0) + 0.0004;
  const co2 = Math.max(400, s.co2 + production - removal * s.co2 + n() * 6);
  if (fault !== null && !scrubber && !backup && co2 >= CO2_ALARM) {
    backup = true;
    note("CO2 alarm, crew switched to backup canisters", "bad");
  }
  if (backup) canisters = Math.max(0, canisters - 1 / CANISTER_TICKS);

  const exercising = crew.filter((v) => v.activity === "Exercise").length;
  const night = hour >= 23 || hour < 7;
  const meal = crew.some((v) => v.activity === "Meal");
  const lab = crew.some((v, i) => v.activity === "Work" && CREW[i].post === "Lab");
  const load =
    13.1 +
    crew.reduce((a, v) => a + EFFORT[v.activity].kw, 0) +
    (meal ? 1.6 : 0) +
    (lab ? 2.3 : 0) +
    (scrubber ? 1.4 : 0) +
    (backup ? 0.35 : 0) +
    (sealed ? -0.8 : 0) +
    (night ? -0.8 : 0) +
    n() * 0.08;
  const gen = 19.6 * (1 - arrayLoss) + 0.15 * Math.sin(tick / 31) + n() * 0.1;
  const battery = clamp(s.battery + (((gen - load) * DT) / 3600 / 120) * 100, 0, 100);
  const use = supplyUse({ ...s, scrubber });
  const perTick = DT / DAY;

  return {
    tick,
    crew,
    co2,
    ppo2: 21.3 + n() * 0.04,
    kpa: 101.3 + n() * 0.03,
    temp: s.temp + (22.3 + exercising * 0.18 - s.temp) * 0.05 + n() * 0.02,
    rh: s.rh + (43 + exercising * 1.4 - s.rh) * 0.05 + n() * 0.1,
    gcr,
    proton,
    gen,
    load,
    battery,
    o2: s.o2 - use.o2 * perTick,
    water: s.water - use.water * perTick,
    food: s.food - use.food * perTick,
    n2: s.n2 - use.n2 * perTick,
    canisters,
    scrubber,
    backup,
    rest,
    fault,
    shelterStart,
    shelterBy,
    alarm,
    allClear,
    arrayLoss,
    events: ev.length ? [...s.events, ...ev].slice(-16) : s.events,
  };
}

function initialShip(tick: number): Ship {
  const hour = hourOf(tick);
  return {
    tick,
    crew: CREW.map((d) => ({
      hr: d.hr * 1.1,
      spo2: d.spo2,
      hrHist: [],
      rate: GCR * d.shield * BODY,
      today: hour * GCR * 1e-3 * d.shield * BODY,
      mission: d.mission,
      event: 0,
      activity: "Work",
      until: null,
    })),
    co2: 2500,
    ppo2: 21.3,
    kpa: 101.3,
    temp: 22.4,
    rh: 44,
    gcr: GCR,
    proton: 0,
    gen: 20.4,
    load: 19,
    battery: 86,
    o2: 520,
    water: 1180,
    food: 1560,
    n2: 128,
    canisters: CANISTERS,
    scrubber: true,
    backup: false,
    rest: false,
    fault: null,
    shelterStart: null,
    shelterBy: null,
    alarm: null,
    allClear: null,
    arrayLoss: 0,
    events: [],
  };
}

function sampleOf(s: Ship): Sample {
  return {
    tick: s.tick,
    co2: s.co2,
    habitat: s.gcr + s.proton,
    crew: s.crew.reduce((a, v) => a + v.rate, 0) / s.crew.length,
    gen: s.gen,
    load: s.load,
  };
}

const UPLINKS = ["Updated flight plan", "Family video messages", "Science team questions", "Lab software patch", "News digest", "Medical team notes"];
const DOWNLINKS = ["Daily crew report", "Science data, 2.4 GB", "Commander video log", "Medical check results", "Engineering snapshot", "Questions for the ground"];

const ORDER_TITLE: Record<Choice, string> = {
  shelter: "Order: build the storm shelter now",
  hold: "Order: stay at stations until the alarm",
  canisters: "Order: switch to backup canisters",
  rest: "Order: cut exertion until the repair",
};

const ACK_TITLE: Record<Choice, string> = {
  shelter: "Crew copies the shelter order",
  hold: "Crew copies the hold order",
  canisters: "Crew copies the canister order",
  rest: "Crew copies the exertion order",
};

export const CHOICE_LABEL: Record<Choice, string> = {
  shelter: "Shelter now",
  hold: "Wait for the onboard alarm",
  canisters: "Switch to backup canisters",
  rest: "Cut exertion and wait",
};

function routine(tick: number, lag: number): Message[] {
  const out: Message[] = [];
  if (mod(tick, 16) === 0) {
    const title = UPLINKS[mod(Math.floor(tick / 16), UPLINKS.length)];
    out.push({ id: `up-${tick}`, dir: "up", title, kind: "routine", sent: tick, arrive: tick + lag, reply: tick + 2 * lag + 10 });
  }
  if (mod(tick, 16) === 8) {
    const title = DOWNLINKS[mod(Math.floor(tick / 16), DOWNLINKS.length)];
    out.push({ id: `down-${tick}`, dir: "down", title, kind: "routine", sent: tick, arrive: tick + lag, reply: tick + 2 * lag + 10 });
  }
  return out;
}

export function createMission(seed = 7): Mission {
  const lag = Math.round(lightSeconds(dayOf(0)) / DT);
  const first = -(HISTORY + lag);
  const all: Ship[] = [initialShip(first)];
  for (let t = first + 1; t <= 0; t += 1) all.push(stepShip(all[all.length - 1], [], { onset: null }));
  const frames = all.slice(-(lag + 1));
  const history = all.slice(0, all.length - lag).slice(-HISTORY).map(sampleOf);
  const messages: Message[] = [];
  for (let t = -lag + 1; t <= 0; t += 1) messages.push(...routine(t, lag));
  return {
    seed,
    tick: 0,
    lag,
    frames,
    history,
    scenario: "nominal",
    started: null,
    onset: null,
    choice: null,
    chosenAt: null,
    orders: [],
    messages,
    log: [
      { tick: -170, text: "Shift handover, day 142", tone: "info", from: "Ground" },
      { tick: -140, text: "Morning medical checks complete", tone: "ok", from: "Ship" },
      { tick: -118, text: "Water processor filter changed", tone: "info", from: "Ship" },
      { tick: -96, text: "Course correction 4 plan sent to the ship", tone: "info", from: "Ground" },
      { tick: -52, text: "Space weather quiet, no flares expected", tone: "ok", from: "Ground" },
      { tick: -20, text: "Lab freezer temperature back in range", tone: "ok", from: "Ship" },
    ],
    outlook: null,
    peak: frames[0].co2,
    initial: null,
  };
}

export const telemetry = (m: Mission) => m.frames[0];

/** Runs the model forward from the latest telemetry with one extra order, to show what each choice leads to. */
function project(m: Mission, choice: Choice): Projection {
  const order: Order = { choice, sent: m.tick, arrive: m.tick + m.lag };
  const orders = [...m.orders, order];
  const env = { onset: m.onset };
  let s = m.frames[0];
  const startCanisters = s.canisters;
  let peak = s.co2;
  let shelterTicks = 0;
  for (let i = 0; i < 520; i += 1) {
    s = stepShip(s, orders, env, true);
    peak = Math.max(peak, s.co2);
    if (s.crew.some(inShelter)) shelterTicks += 1;
    if (m.scenario === "storm" && s.allClear !== null) break;
    if (m.scenario === "scrubber" && s.scrubber) break;
  }
  return {
    choice,
    dose: s.crew.reduce((a, v) => a + v.event, 0) / s.crew.length,
    shelterHours: (shelterTicks * DT) / 3600,
    peakCo2: peak,
    canisters: startCanisters - s.canisters,
    inTime: m.onset !== null && order.arrive + SETUP <= m.onset,
  };
}

function outlookOf(m: Mission): Projection[] | null {
  if (m.scenario === "storm") return [project(m, "shelter"), project(m, "hold")];
  if (m.scenario === "scrubber") return [project(m, "canisters"), project(m, "rest")];
  return null;
}

export function step(m: Mission): Mission {
  const tick = m.tick + 1;
  const ship = stepShip(m.frames[m.frames.length - 1], m.orders, { onset: m.onset });
  const frames = [...m.frames.slice(1), ship];
  const history = push(m.history, sampleOf(frames[0]), HISTORY);
  const acks: Message[] = m.orders
    .filter((o) => o.arrive === tick)
    .map((o) => ({ id: `ack-${tick}`, dir: "down", title: ACK_TITLE[o.choice], kind: "reply", sent: tick, arrive: tick + m.lag, reply: tick + 2 * m.lag + 2 }));
  const messages = [...m.messages.filter((x) => x.arrive > tick - 40), ...routine(tick, m.lag), ...acks].slice(-16);
  const peak = m.scenario === "nominal" ? frames[0].co2 : Math.max(m.peak, frames[0].co2);
  const next: Mission = { ...m, tick, frames, history, messages, peak };
  if (m.scenario !== "nominal" && m.choice === null && !resolved(next) && tick % 6 === 0) next.outlook = outlookOf(next);
  return next;
}

/** True once telemetry shows the scenario is over. */
export function resolved(m: Mission): boolean {
  const t = m.frames[0];
  if (m.scenario === "storm") return t.allClear !== null;
  if (m.scenario === "scrubber") return t.fault !== null && t.scrubber;
  return false;
}

/** Clears a finished scenario so another can start. Doses and the log are kept. */
function rearm(m: Mission): Mission {
  if (m.scenario === "nominal" || !resolved(m)) return m;
  const frames = m.frames.map((f) => ({ ...f, shelterStart: null, shelterBy: null, alarm: null, allClear: null, fault: null, scrubber: true, backup: false, rest: false }));
  return { ...m, frames, scenario: "nominal", started: null, onset: null, choice: null, chosenAt: null, outlook: null };
}

/** True when a new scenario can start: nothing is running, or the last one is over. */
export const canStart = (m: Mission) => m.scenario === "nominal" || resolved(m);

export function startStorm(input: Mission): Mission {
  const m = rearm(input);
  if (m.scenario !== "nominal") return m;
  const onset = m.tick + ONSET;
  const next: Mission = {
    ...m,
    scenario: "storm",
    started: m.tick,
    onset,
    choice: null,
    chosenAt: null,
    peak: m.frames[0].co2,
    log: [...m.log, { tick: m.tick, text: "Forecasters see a major solar flare, protons due at the ship", tone: "warn" as Tone, from: "Ground" as const }].slice(-12),
  };
  const outlook = outlookOf(next);
  return { ...next, outlook, initial: outlook };
}

/** The scrubber failed on the ship one light time ago, so the fault shows in telemetry right away. */
export function startScrubber(input: Mission): Mission {
  const m = rearm(input);
  if (m.scenario !== "nominal") return m;
  const base = m.frames[0];
  let s: Ship = { ...base, scrubber: false, fault: base.tick, events: [...base.events, { tick: base.tick, text: "Primary CO2 scrubber stopped", tone: "warn" as Tone }].slice(-16) };
  const frames = [s];
  for (let k = 0; k < m.lag; k += 1) {
    s = stepShip(s, m.orders, { onset: m.onset });
    frames.push(s);
  }
  const next: Mission = { ...m, frames, scenario: "scrubber", started: m.tick, onset: null, choice: null, chosenAt: null, peak: frames[0].co2 };
  const outlook = outlookOf(next);
  return { ...next, outlook, initial: outlook };
}

export function decide(m: Mission, choice: Choice): Mission {
  if (m.choice !== null || m.scenario === "nominal") return m;
  const order: Order = { choice, sent: m.tick, arrive: m.tick + m.lag };
  const message: Message = { id: `order-${m.tick}`, dir: "up", title: ORDER_TITLE[choice], kind: "order", sent: m.tick, arrive: order.arrive, reply: order.arrive + 2 + m.lag };
  return {
    ...m,
    choice,
    chosenAt: m.tick,
    orders: [...m.orders, order],
    messages: [...m.messages, message].slice(-16),
    log: [...m.log, { tick: m.tick, text: `You sent: ${CHOICE_LABEL[choice].toLowerCase()}`, tone: "info" as Tone, from: "Ground" as const }].slice(-12),
  };
}

/** Earth-side log and the ship events telemetry has delivered so far, newest first, stamped with Earth time. */
export function flightLog(m: Mission, limit = 7): LogEntry[] {
  const seen = m.frames[0].events.map((e) => ({ tick: e.tick + m.lag, text: e.text, tone: e.tone, from: "Ship" as const }));
  return [...m.log, ...seen].sort((a, b) => b.tick - a.tick).slice(0, limit);
}

export const REPAIR_TICKS = REPAIR;
export const CANISTER_STOCK = CANISTERS;

/** Health status for one crew member, worst reason first. */
export function crewStatus(i: number, s: Ship): { tone: Tone; reason: string } {
  const def = CREW[i];
  const v = s.crew[i];
  if (s.proton > 2000 && v.activity !== "Storm shelter") return { tone: "bad", reason: "Exposed to the proton storm" };
  if (v.spo2 < 92) return { tone: "bad", reason: "Oxygen saturation very low" };
  if (v.hr > 170) return { tone: "bad", reason: "Heart rate very high" };
  if (v.today > 5) return { tone: "warn", reason: "High dose today" };
  if (s.co2 >= CO2_CAUTION && v.activity !== "Sleep") return { tone: "warn", reason: "CO2 headache likely" };
  if (def.sleep < 5.5) return { tone: "warn", reason: `Short sleep, ${def.sleep.toFixed(1)} h` };
  if (v.hr > 115 && v.activity !== "Exercise") return { tone: "warn", reason: "Heart rate up at rest" };
  if (v.spo2 < 95) return { tone: "warn", reason: "Oxygen saturation low" };
  return { tone: "ok", reason: "" };
}
