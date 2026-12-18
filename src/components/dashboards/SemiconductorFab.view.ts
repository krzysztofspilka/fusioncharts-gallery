import type { Delta, Status, TimeRange } from "@/components/dashboards/kit";
import type { Cell, CleanPoint } from "@/components/dashboards/SemiconductorFab.charts";
import {
  AREAS,
  BAYS,
  CH_LETTERS,
  chamberName,
  chamberOf,
  CLEAN_BAYS,
  cleanAt,
  clock,
  DAY,
  DRIFT_CH,
  faultAt,
  FAULT_CRITICAL,
  FAULT_WATCH,
  isInhibited,
  LAYER_TARGET,
  openViolations,
  PARAMS,
  planOuts,
  PRODUCTS,
  TOOLS,
  toolOf,
  toolState,
  type Fab,
  type Flow,
  type Point,
} from "@/components/dashboards/SemiconductorFab.sim";

/** Minutes of history each time range shows on the SPC and comparison charts. */
export const SPAN: Record<TimeRange, number> = { live: 360, "1h": 60, "24h": DAY, replay: 360 };
export const SPAN_TEXT: Record<TimeRange, string> = { live: "last 6 h", "1h": "last hour", "24h": "last 24 h", replay: "6 h before the replay time" };

export const RANGE_NOTE: Record<TimeRange, string> = {
  live: "Streaming, 1 s is 1 simulated minute. Changes against 1 h ago",
  "1h": "Last hour, still updating. Changes against 1 h ago",
  "24h": "Last 24 hours, still updating. Changes against 24 h ago",
  replay: "Recorded day, live feed paused. Changes against 1 h before",
};

export function bayCells(f: Fab, bay: number): Cell[] {
  const b = BAYS[bay];
  const out: Cell[] = [];
  for (let i = 0; i < b.count; i++) {
    const tool = b.first + i;
    const state = toolState(f, tool, f.t);
    const inhibited = isInhibited(f, tool, f.t);
    for (let c = 0; c < AREAS[b.area].chambers; c++) {
      const ch = chamberOf(tool, c);
      out.push({ ch, fault: faultAt(f, ch, f.t), state, inhibited });
    }
  }
  return out;
}

export function bayChambers(bay: number): number[] {
  const b = BAYS[bay];
  return Array.from({ length: b.count }, (_, i) => Array.from({ length: AREAS[b.area].chambers }, (_, c) => chamberOf(b.first + i, c))).flat();
}

export function cleanPoints(f: Fab, range: TimeRange): CleanPoint[] {
  const step = range === "24h" ? 15 : 1;
  const span = range === "24h" ? DAY : 60;
  const end = Math.floor(f.t / step) * step;
  const out: CleanPoint[] = [];
  for (let t = end - span + step; t <= end; t += step) out.push({ t, values: CLEAN_BAYS.map((_, b) => cleanAt(f, b, t)) });
  return out;
}

export function compareSeries(f: Fab, a: number, b: number, range: TimeRange) {
  const step = range === "24h" ? 20 : range === "1h" ? 1 : 5;
  const span = SPAN[range];
  const end = Math.floor(f.t / step) * step;
  const labels: string[] = [];
  const va: number[] = [];
  const vb: number[] = [];
  for (let t = end - span + step; t <= end; t += step) {
    labels.push(clock(t));
    va.push(faultAt(f, a, t));
    vb.push(faultAt(f, b, t));
  }
  return { labels, a: va, b: vb, step };
}

/** Cycle time of the last 40 lots of each product that left the fab. */
export function cycleValues(f: Fab): number[][] {
  return PRODUCTS.map((_, p) => {
    const out: number[] = [];
    for (let i = f.lots.length - 1; i >= 0 && out.length < 40; i--) {
      const l = f.lots[i];
      if (l.product === p && l.ct !== null) out.push(l.ct);
    }
    return out;
  });
}

/** The chamber with the thickest band, if it stands out. */
export function culpritOf(flows: Flow[]): Flow | null {
  const chambers = flows.filter((x) => / [A-D]$/.test(x.to));
  const top = chambers.reduce<Flow | null>((best, x) => (!best || x.value > best.value ? x : best), null);
  if (!top || top.value < 3) return null;
  const second = chambers.filter((x) => x !== top).reduce((m, x) => Math.max(m, x.value), 0);
  return top.value >= second + 2 ? top : null;
}

export function pointStatus(f: Fab, pt: Point): Status {
  const v = f.violations.filter((x) => x.ch === pt.ch && x.k === pt.k);
  if (v.some((x) => x.rule === "beyond")) return "critical";
  if (v.length) return "watch";
  return "normal";
}

export const zStatus = (z: number): Status => (Math.abs(z) > 3 ? "critical" : Math.abs(z) > 2 ? "watch" : "normal");

/* Header ----------------------------------------------------------------------------------- */

export function headlineOf(f: Fab): { status: Status; title: string; detail: string } {
  const t = f.t;
  const active = f.outages.filter((o) => t >= o.from && t < o.to);
  const scenHolds = f.holds.filter((h) => h.scen).length;
  const inhibit = active.find((o) => o.kind === "inhibit");
  if (inhibit) {
    return {
      status: "critical",
      title: `${TOOLS[toolOf(inhibit.ch)].name} inhibited, chamber ${CH_LETTERS[inhibit.ch & 3]} out of control`,
      detail: scenHolds ? `${scenHolds} lots on hold from ${chamberName(inhibit.ch)}. Chamber clean due` : `Fault score ${Math.round(faultAt(f, inhibit.ch, t))}. Clean and requalify before release`,
    };
  }
  const clean = active.find((o) => o.kind === "clean");
  if (clean) return { status: "watch", title: `Chamber clean in progress on ${chamberName(clean.ch)}`, detail: `Back in service after a qualification lot, about ${Math.max(0, Math.round((clean.to - t) / 60 + 0.5))} h` };
  const qual = active.find((o) => o.kind === "qual");
  if (qual) return { status: "watch", title: `Qualification lot running on ${chamberName(qual.ch)}`, detail: "Release to production when it passes" };
  const open = openViolations(f);
  const beyond = open.filter((v) => v.rule === "beyond" && t - v.t < 45).pop();
  if (beyond) return { status: "critical", title: `${PARAMS[beyond.p].short} outside control limits on ${chamberName(beyond.ch)}`, detail: "Lot held automatically. Engineer reviewing the chamber" };
  const warm = f.episodes.filter((e) => t >= e.start && t < e.end).map((e) => ({ ch: e.ch, fault: faultAt(f, e.ch, t) })).filter((x) => x.fault >= FAULT_WATCH);
  if (warm.length) {
    const top = warm.sort((a, b) => b.fault - a.fault)[0];
    return { status: "watch", title: `Fault score rising on ${chamberName(top.ch)}`, detail: `Score ${Math.round(top.fault)}, the tool is inhibited at ${FAULT_CRITICAL}` };
  }
  if (scenHolds) return { status: "watch", title: `${scenHolds} lots on hold from ${chamberName(DRIFT_CH)}`, detail: "Waiting for engineering review" };
  return { status: "normal", title: "All tools in control", detail: `${open.length} SPC violations under review, ${f.holds.length} lots on hold` };
}

/* KPIs ------------------------------------------------------------------------------------- */

export const KPI_DEFS: { label: string; short: string; unit?: string; digits: number; upGood: boolean | null; pts?: boolean }[] = [
  { label: "Wafer outs today", short: "Wafer outs", digits: 0, upGood: true },
  { label: "Line yield", short: "Line yield", unit: "%", digits: 2, upGood: true, pts: true },
  { label: "Die yield", short: "Die yield", unit: "%", digits: 1, upGood: true, pts: true },
  { label: "WIP", short: "WIP", unit: "wafers", digits: 0, upGood: null },
  { label: "Average cycle time", short: "Cycle time", unit: "days", digits: 1, upGood: false },
  { label: "Tools down", short: "Tools down", digits: 0, upGood: false },
  { label: "Open SPC violations", short: "SPC open", digits: 0, upGood: false },
  { label: "Lots on hold", short: "On hold", digits: 0, upGood: false },
];

const WIP_TARGET = LAYER_TARGET.reduce((a, b) => a + b, 0);

export function kpiStatus(i: number, v: number, f: Fab): Status {
  switch (i) {
    case 0:
      return v < planOuts(f.t) * 0.93 ? "watch" : "normal";
    case 1:
      return v < 97.5 ? "critical" : v < 98.3 ? "watch" : "normal";
    case 2:
      return v < 88.5 ? "critical" : v < 90 ? "watch" : "normal";
    case 3:
      return v > WIP_TARGET * 1.04 ? "watch" : "normal";
    case 4:
      return v > 48.5 ? "watch" : "normal";
    case 5:
      return v >= 45 ? "critical" : v >= 34 ? "watch" : "normal";
    case 6:
      // Critical while a fresh out-of-limits point waits for disposition, watch once it is being worked.
      return openViolations(f).some((x) => x.rule === "beyond" && (x.scen || f.t - x.t < 45)) ? "critical" : v >= 5 || openViolations(f).some((x) => x.rule === "beyond") ? "watch" : "normal";
    case 7:
      return v >= 17 ? "critical" : v >= 12 ? "watch" : "normal";
    default:
      return "normal";
  }
}

const fmt = (v: number, digits: number) => v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const fmtKpi = (i: number, v: number) => fmt(v, KPI_DEFS[i].digits);

/** Spark values and the value to compare against: an hour ago, or a day ago in the 24 h view. */
export function trendOf(f: Fab, range: TimeRange, i: number): { spark: number[]; then: number | null } {
  const s = f.samples;
  if (range === "24h") {
    const list = s.filter((x) => x.t > f.t - DAY);
    return { spark: list.filter((_, j) => j % 15 === 0).map((x) => x.k[i]), then: list.length ? list[0].k[i] : null };
  }
  const list = s.filter((x) => x.t > f.t - 60);
  const old = s.find((x) => x.t >= f.t - 60);
  return { spark: list.map((x) => x.k[i]), then: old ? old.k[i] : null };
}

export function deltaOf(i: number, now: number, then: number | null, f: Fab): Delta | undefined {
  const def = KPI_DEFS[i];
  if (i === 0) {
    const d = now - planOuts(f.t);
    return { text: `${d > 0 ? "+" : d < 0 ? "−" : ""}${fmt(Math.abs(d), 0)} vs plan`, direction: d > 0 ? "up" : d < 0 ? "down" : "flat", good: d >= 0 };
  }
  if (then === null) return undefined;
  const d = now - then;
  const shown = Math.abs(d) < (def.digits ? 0.5 / 10 ** def.digits : 0.5) ? 0 : d;
  const text = `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${fmt(Math.abs(shown), def.digits)}${def.pts ? " pts" : ""}`;
  return { text, direction: shown > 0 ? "up" : shown < 0 ? "down" : "flat", good: def.upGood === null ? undefined : shown > 0 ? def.upGood : !def.upGood };
}

export function kpiNote(i: number, f: Fab): string | undefined {
  switch (i) {
    case 0:
      return `Plan ${fmt(planOuts(f.t), 0)}`;
    case 1:
      return "7 days";
    case 2:
      return "Last 20 lots";
    case 3:
      return `Target ${fmt(WIP_TARGET, 0)}`;
    case 4:
      return "Last 60 lots";
    case 5: {
      const n = TOOLS.filter((_, tool) => isInhibited(f, tool, f.t)).length;
      return n ? `${n} inhibited` : `Of ${TOOLS.length} tools`;
    }
    case 6: {
      const n = openViolations(f).filter((x) => x.rule === "beyond").length;
      return n ? `${n} outside limits` : "Under review";
    }
    case 7: {
      const n = f.holds.filter((h) => h.scen).length;
      return n ? `${n} from ${chamberName(DRIFT_CH)}` : "Across all layers";
    }
  }
  return undefined;
}

;
