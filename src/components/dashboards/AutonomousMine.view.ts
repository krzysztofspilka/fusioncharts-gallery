import type { Delta, Status } from "@/components/dashboards/kit";
import { MINES, SHOVELS, TRUCKS } from "@/components/dashboards/AutonomousMine.geo";
import {
  DAYS_WATCH,
  fmtDays,
  type MineSim,
  planMoved,
  planRailed,
  type Sample,
  SHIP_RATE,
  targetCycle,
  TRAINS,
} from "@/components/dashboards/AutonomousMine.sim";

/**
 * What the header tiles show, for one mine or all four, at any recorded minute.
 * Pure functions over the recorded samples, so Live, 1 h, 24 h and Replay read the same way.
 */

export interface Tile {
  label: string;
  value: string;
  unit?: string;
  delta?: Delta;
  spark: number[];
  status: Status;
  note?: string;
}

const sum = (list: number[], mine: number | null) => (mine === null ? list.reduce((a, b) => a + b, 0) : list[mine]);
const mines = (mine: number | null) => (mine === null ? MINES.map((_, i) => i) : [mine]);
const fleetSize = (mine: number | null) => TRUCKS.filter((x) => mine === null || x.mine === mine).length;

function signed(d: number, digits: number, unit: string): string {
  const shown = Math.abs(d) < 10 ** -digits / 2 ? 0 : d;
  return `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${Math.abs(shown).toFixed(digits)}${unit}`;
}

function change(d: number, digits: number, unit: string, upGood: boolean | null): Delta {
  const shown = Math.abs(d) < 10 ** -digits / 2 ? 0 : d;
  return { text: signed(d, digits, unit), direction: shown > 0 ? "up" : shown < 0 ? "down" : "flat", good: upGood === null ? undefined : shown >= 0 ? upGood : !upGood };
}

function cycleOf(p: Sample, mine: number | null): number {
  if (mine !== null) return p.cycle[mine];
  let w = 0;
  let v = 0;
  MINES.forEach((_, m) => {
    w += p.op[m];
    v += p.cycle[m] * p.op[m];
  });
  return w ? v / w : 0;
}

function utilOf(p: Sample, mine: number | null): number {
  if (mine !== null) return p.util[mine];
  let w = 0;
  let v = 0;
  MINES.forEach((m, k) => {
    w += m.shovels.length;
    v += p.util[k] * m.shovels.length;
  });
  return v / w;
}

function daysOf(p: Sample, mine: number | null): number {
  if (mine !== null) return p.days[mine];
  return p.stock.reduce((a, b) => a + b, 0) / SHIP_RATE.reduce((a, b) => a + b, 0);
}

/** Header tiles. `short` drops the words after each change and the notes, for two tiles a row on phones. */
export function tiles(s: MineSim, idx: number, mine: number | null, wide: boolean, short = false): Tile[] {
  const list = s.samples;
  const cur = list[idx];
  const hour = list[Math.max(0, idx - 60)];
  // Sparks: the last hour every two minutes, or the last day every half hour.
  const spark = (pick: (p: Sample) => number) => {
    const out: number[] = [];
    const every = wide ? 30 : 2;
    const span = wide ? 1440 : 60;
    for (let k = Math.max(0, idx - span); k <= idx; k += every) out.push(pick(list[k]));
    if (out.length && list[idx] !== undefined && (idx - Math.max(0, idx - span)) % every !== 0) out.push(pick(list[idx]));
    return out;
  };
  const t = cur.t;

  const moved = sum(cur.moved, mine);
  const plan = mines(mine).reduce((a, m) => a + planMoved(m, t), 0);
  const ratio = plan > 0 ? moved / plan : 1;

  const op = sum(cur.op, mine);
  const total = fleetSize(mine);
  const faults = s.trucks.filter((tr, i) => tr.st === "fault" && (mine === null || TRUCKS[i].mine === mine)).length;
  const shop = total - op - faults;

  const cyc = cycleOf(cur, mine);
  const target = targetCycle(mine);

  const util = utilOf(cur, mine);
  const transit = sum(cur.transit, mine);
  const held = sum(cur.held, mine);

  const railed = sum(cur.railed, mine);
  const railPlan = mines(mine).reduce((a, m) => a + planRailed(m, t), 0);
  const railRatio = railPlan > 0 ? railed / railPlan : 1;

  const days = daysOf(cur, mine);
  const lowest = mines(mine).reduce((a, m) => (cur.days[m] < cur.days[a] ? m : a), mines(mine)[0]);
  const lowDays = cur.days[lowest];

  const safety = sum(cur.safety, mine);
  const lvOpen = s.lv && (mine === null || s.lv.mine === mine) && s.lv.until > t ? 1 : 0;

  const pctDelta = (r: number): Delta => change((r - 1) * 100, 1, short ? "%" : "% vs plan", true);
  const w = (text: string) => (short ? "" : text);

  const out: Tile[] = [
    {
      label: "Tonnes today",
      value: (moved / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 }),
      unit: "kt",
      delta: pctDelta(ratio),
      spark: spark((p) => (sum(p.moved, mine) - mines(mine).reduce((a, m) => a + planMoved(m, p.t), 0)) / 1000),
      status: ratio < 0.95 ? "critical" : ratio < 0.975 ? "watch" : "normal",
      note: `Plan ${(plan / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 })} kt`,
    },
    {
      label: "Trucks operating",
      value: String(op),
      unit: `of ${total}`,
      delta: change(op - sum(hour.op, mine), 0, w(" in 1 h"), true),
      spark: spark((p) => sum(p.op, mine)),
      status: faults > 0 ? "watch" : "normal",
      note: faults > 0 ? `${faults} in fault` : `${shop} in workshop`,
    },
    {
      label: "Haul cycle",
      value: cyc.toFixed(1),
      unit: "min",
      delta: change(cyc - target, 1, w(" vs target"), false),
      spark: spark((p) => cycleOf(p, mine)),
      status: cyc > target * 1.3 ? "critical" : cyc > target * 1.12 ? "watch" : "normal",
    },
    {
      label: short ? "Shovel use" : "Shovel utilization",
      value: util.toFixed(0),
      unit: "%",
      delta: change(util - utilOf(hour, mine), 1, w(" pts in 1 h"), true),
      spark: spark((p) => utilOf(p, mine)),
      status: util < 70 ? "watch" : "normal",
      note: `${SHOVELS.filter((x) => mine === null || x.mine === mine).length} shovels`,
    },
    {
      label: "Trains in transit",
      value: String(transit),
      unit: mine === null ? `of ${TRAINS}` : undefined,
      delta: change(transit - sum(hour.transit, mine), 0, w(" in 1 h"), null),
      spark: spark((p) => sum(p.transit, mine)),
      status: held > 0 ? "watch" : "normal",
      note: held > 0 ? `${held} held` : undefined,
    },
    {
      label: "Railed today",
      value: (railed / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 }),
      unit: "kt",
      delta: pctDelta(railRatio),
      spark: spark((p) => sum(p.railed, mine) / 1000),
      status: railRatio < 0.85 ? "watch" : "normal",
    },
    {
      label: "Port stockpile",
      value: fmtDays(days),
      unit: "days",
      delta: change(days - daysOf(hour, mine), 2, "", true),
      spark: spark((p) => daysOf(p, mine)),
      status: lowDays < DAYS_WATCH ? "watch" : "normal",
      note: mine === null ? `${MINES[lowest].grade} ${fmtDays(lowDays)}` : MINES[mine].grade,
    },
    {
      label: short ? "Safety" : "Safety interactions",
      value: String(safety),
      unit: "today",
      delta: change(safety - (sum(hour.safety, mine) > safety ? 0 : sum(hour.safety, mine)), 0, w(" in 1 h"), false),
      spark: spark((p) => sum(p.safety, mine)),
      status: lvOpen ? "critical" : "normal",
      note: lvOpen ? "1 open now" : undefined,
    },
  ];
  return out.map((tile) => (short && tile.status === "normal" ? { ...tile, note: undefined } : tile));
}
