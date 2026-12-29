import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import "./flow.css";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusIcon, statusHex, statusText, toneHex, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CIRCUITS, circuitName, SGT_LIMIT, SGTS, SUB_BY_ID, type Sub } from "@/components/dashboards/GridControl.net";
import { ampsOf, BAND_SHARE, clock, DAY, forecastAt, loadStatus, pctText, RATING_A, SUB_INDEX, type Frame, type MinuteRow } from "@/components/dashboards/GridControl.sim";
import { ink, LAYOUT, SERIES, surface, type FlowLine } from "@/components/dashboards/GridControl.charts";
import { REAL_DATE, SOURCES } from "@/components/dashboards/GridControl.real";

const LABEL = "text-note text-muted";
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export function Key({ color, label, line, dashed }: { color: string; label: string; line?: boolean; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : (
        <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

/** How fast the dots of a line run, in seconds for each step of 30 px: the more power, the faster. Steps, so a small change doesn't restart them. */
const pace = (mw: number) => (30 / (16 + Math.min(4, Math.round(Math.abs(mw) / 500)) * 11)).toFixed(2);

/** The power on the move: dots behind a network diagram that run along its lines, in the direction of the flow. */
export function PowerFlow({ lines, mode }: { lines: readonly FlowLine[]; mode: ChartMode }) {
  return (
    <svg className="power-flow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lines.map(({ points, mw, color }, i) => {
        const way = mw < 0 ? [...points].reverse() : points;
        return Math.abs(mw) > 1 && <path key={i} d={`M${way.map(([x, y]) => `${x.toFixed(2)} ${(100 - y).toFixed(2)}`).join("L")}`} stroke={color ?? (mode === "dark" ? "#28d9c5" : "#17b8a6")} style={{ animationDuration: `${pace(mw)}s` }} />;
      })}
    </svg>
  );
}

/** The signs of the schema on Home, on a grid of 24. */
const SIGNS: Record<(typeof LAYOUT)["sources" | "uses"][number]["id"], string> = {
  wind: "M12 11v10M9.5 21h5M12 9V2.500c1.8 1.5 2 4.5 0 6.500M12.7 10l5.7 3.200c-2.2.9-4.9-.4-5.7-3.200M11.3 10l-5.7 3.200c2.2.9 4.9-.4 5.7-3.2",
  nuclear: "M12 12h.01M12 3.500c2.2 0 3.5 3.8 3.5 8.500s-1.3 8.5-3.5 8.5-3.5-3.8-3.5-8.500S9.8 3.5 12 3.500ZM4.6 7.750c1.1-1.9 5.1-1.1 9.1 1.200s6.8 5.3 5.7 7.3-5.1 1.1-9.1-1.2-6.8-5.3-5.7-7.300ZM19.4 7.750c-1.1-1.9-5.1-1.1-9.1 1.200s-6.8 5.3-5.7 7.3 5.1 1.1 9.1-1.2 6.8-5.3 5.7-7.300Z",
  solar: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M18.7 5.300l-1.4 1.400M6.7 17.300l-1.4 1.4",
  gas: "M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.2 1.5 1 2.3 1.8 2.500C10 9 10.5 5.5 12 3Z",
  imports: "M3 14c2 0 2-2 4.5-2S10 14 12 14s2-2 4.5-2 2.5 2 4.5 2M3 19c2 0 2-2 4.5-2s2.5 2 4.5 2 2-2 4.5-2 2.5 2 4.5 2M12 9V2.500M9 6l3 3 3-3",
  homes: "M4 11.5 12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5",
  industry: "M3.5 20V9.500l5.5 3.500V9.500l5.5 3.500V4h6v16ZM8 16.500h.01M12 16.500h.01M16 16.500h.01",
  rail: "M8 3.500h8A2.5 2.5 0 0 1 18.5 6v9a2.5 2.5 0 0 1-2.5 2.500H8A2.5 2.5 0 0 1 5.5 15V6A2.5 2.5 0 0 1 8 3.500ZM5.5 11h13M9 14.200h.01M15 14.200h.01M8.5 17.5 6.5 21M15.5 17.500l2 3.5",
  offices: "M5 20.500v-17h9v17M14 9h5v11.500M3.5 20.500h17M8 7h3M8 11h3M8 15h3",
};

/** A sign over each plant and each place that uses power. They lie over the chart, whose boxes keep the pointer. */
export function GridSigns() {
  const { sources, uses, transformers, x } = LAYOUT;
  return (
    <div className="grid-signs" aria-hidden="true">
      {[...sources.map((node) => ({ ...node, x: x.sources })), ...uses.map((node) => ({ ...node, x: x.uses }))].map((node) => (
        <svg key={node.id} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ left: `${node.x}%`, top: `${100 - node.y}%` }}>
          <path d={SIGNS[node.id]} />
        </svg>
      ))}
      {transformers.map((y) => (
        <svg key={y} viewBox="0 0 42 28" className="grid-rings" fill="none" stroke="currentColor" strokeWidth="2" style={{ left: `${x.transformers}%`, top: `${100 - y}%` }}>
          <circle cx="14.5" cy="14" r="12" />
          <circle cx="27.5" cy="14" r="12" />
        </svg>
      ))}
    </div>
  );
}

export function Keys({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-note text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

export function Reading({ label, value, unit, status, note }: { label: string; value: string; unit?: string; status?: Status; note?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 flex items-center gap-1.5 text-2xl font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {flagged && <StatusIcon status={status} />}
        <span>
          {value}
          {unit && <span className="ml-1 text-sm text-muted">{unit}</span>}
        </span>
      </p>
      {note && <p className="mt-0.5 text-note text-muted">{note}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- demand vs forecast (FusionTime)

const TIME_PACKS: Pack[] = ["timeseries"];
const SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Actual", type: "number" },
  { name: "Forecast", type: "number" },
  { name: "Low", type: "number" },
  { name: "High", type: "number" },
];

const pad = (n: number) => String(n).padStart(2, "0");
/** A wall-clock stamp for grid time `t`. `day0` is the day's midnight as if the clock were UTC, so no time zone shifts it. */
function stamp(day0: number, t: number): string {
  const d = new Date(day0 + t * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

const gw = (mw: number) => Math.round(mw / 10) / 100;

export type DemandRange = "live" | "1h" | "24h";

/** Latest actual demand in the rows, MW. */
function demandOf(rows: (string | number | null)[][]): number {
  for (let i = rows.length - 1; i >= 0; i--) if (typeof rows[i][1] === "number") return (rows[i][1] as number) * 1000;
  return 30000;
}

function demandSource(table: unknown, mode: ChartMode, day0: number, now: number, range: DemandRange, nowDemand: number) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: mode === "dark" ? "#9098aa" : "#5a6175", "font-size": "13px" };
  const grid = mode === "dark" ? "#262a35" : "#e7eaf1";
  const from = range === "1h" ? now - 3600 : range === "24h" ? now - DAY : Math.floor(now / DAY) * DAY;
  const to = range === "1h" ? now + 900 : range === "24h" ? now : Math.floor(now / DAY) * DAY + DAY - 60;
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: [SERIES.band[mode], SERIES.forecast[mode], SERIES.actual[mode]].join(","),
      animation: "0",
      style: {
        background: { fill: surface(mode) },
        canvas: { fill: surface(mode), stroke: grid, "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    navigator: { enabled: 0 },
    extensions: { customrangeselector: { enabled: "0" }, standardrangeselector: { enabled: "0" } },
    legend: { enabled: 0 },
    xAxis: {
      plot: "Time",
      outputTimeFormat: { year: "%Y", month: "%b", day: "%b %-d", hour: "%H:%M", minute: "%H:%M" },
      initialInterval: { from: stamp(day0, from), to: stamp(day0, to) },
      timemarker: [
        {
          start: stamp(day0, now),
          label: "Now",
          timeFormat: "%Y-%m-%d %H:%M",
          style: { marker: { fill: ink(mode), stroke: ink(mode), opacity: 0.6 }, text: { ...text, fill: ink(mode) } },
        },
      ],
      style: { "tick-text": text, "label-major": text, "label-minor": text, "label-context": text, "tick-mark": { stroke: grid } },
    },
    yAxis: [
      {
        plot: [
          {
            value: { low: "Low", high: "High" },
            type: "area-range",
            name: "Forecast band",
            style: { area: { fill: SERIES.band[mode], "fill-opacity": mode === "dark" ? 0.2 : 0.14 }, line: { stroke: SERIES.band[mode], "stroke-opacity": 0.25, "stroke-width": 1 } },
          },
          { value: "Forecast", type: "line", style: { line: { stroke: SERIES.forecast[mode], "stroke-width": 1.5, "stroke-dasharray": "5 4" } } },
          { value: "Actual", type: "line", style: { line: { stroke: SERIES.actual[mode], "stroke-width": 2.4 } } },
        ],
        title: "",
        min: range === "1h" ? Math.floor(nowDemand / 1000 - 3) : 15,
        max: range === "1h" ? Math.ceil(nowDemand / 1000 + 3) : 45,
        format: { suffix: " GW" },
        style: { "tick-text": text },
      },
    ],
    tooltip: {
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", color: mode === "dark" ? "#c2c8d6" : "#d5dae4" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

/** Actual demand for every past minute, then the forecast and its band to the end of today. */
export function buildDemandRows(minutes: MinuteRow[], day0: number): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [];
  for (const m of minutes) {
    const f = m.forecast;
    rows.push([stamp(day0, m.t), gw(m.demand), gw(f), gw(f * (1 - BAND_SHARE)), gw(f * (1 + BAND_SHARE))]);
  }
  const now = minutes[minutes.length - 1].t;
  const end = Math.floor(now / DAY) * DAY + DAY;
  for (let t = Math.ceil((now + 60) / 300) * 300; t <= end; t += 300) {
    const f = forecastAt(t);
    rows.push([stamp(day0, t), null, gw(f), gw(f * (1 - BAND_SHARE)), gw(f * (1 + BAND_SHARE))]);
  }
  return rows;
}

/**
 * FusionTime needs a DataTable, which is built asynchronously, so this chart manages its own
 * instance: it mounts once per theme or range and is refreshed in place each grid minute.
 */
export const DemandChart = memo(function DemandChart({
  rows,
  mode,
  day0,
  now,
  range,
  label,
  className,
}: {
  rows: (string | number | null)[][];
  mode: ChartMode;
  day0: number;
  now: number;
  range: DemandRange;
  label: string;
  className: string;
}) {
  const [first, setFirst] = useState<{ key: string; ds: object } | null>(null);
  const chart = useRef<FusionChartInstance | null>(null);
  const ready = useRef(false);
  const latest = useRef({ rows, now });
  const key = `${mode}|${range}|${day0}`;

  useEffect(() => {
    latest.current = { rows, now };
  });

  useEffect(() => {
    let active = true;
    ready.current = false;
    chart.current = null;
    const { rows: r, now: n } = latest.current;
    makeDataTable(r, SCHEMA).then((table) => {
      if (active) setFirst({ key, ds: demandSource(table, mode, day0, n, range, demandOf(r)) });
    });
    return () => {
      active = false;
    };
  }, [key, mode, day0, range]);

  // Each new grid minute rebuilds the table and swaps it into the drawn chart.
  useEffect(() => {
    if (!ready.current || !chart.current) return;
    let active = true;
    makeDataTable(rows, SCHEMA).then((table) => {
      const c = chart.current as FusionChartInstance | null;
      if (active && ready.current && c && !c.disposed && typeof c.setJSONData === "function") c.setJSONData(demandSource(table, mode, day0, now, range, demandOf(rows)));
    });
    return () => {
      active = false;
    };
    // The minute row count drives the refresh; the latest values ride along.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  if (!first || first.key !== key) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <div role="img" aria-label={label} className={className}>
      <FusionRender
        key={first.key}
        packs={TIME_PACKS}
        type="timeseries"
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={first.ds}
        onRender={(c) => {
          chart.current = c;
          c.addEventListener?.("renderComplete", () => {
            ready.current = true;
          });
        }}
      />
    </div>
  );
});

// ---------------------------------------------------------------- top loaded circuits

/** The word "Limit" beside the dashed line, in the line's red: a shade deeper on white, where small type needs 4.5:1. */
const limitInk = (mode: ChartMode) => (mode === "dark" ? toneHex("bad", mode) : "#d83548");

/** A transformer's hot-spot temperature as an upright bar from 0 to 150 °C, with its limit dashed. */
export function HotSpotBar({ value, status, name, mode }: { value: number; status: Status; name: string; mode: ChartMode }) {
  const MAX = 150;
  const at = (v: number) => `${Math.max(0, Math.min(100, (v / MAX) * 100))}%`;
  return (
    <div role="img" aria-label={`${name} hot-spot ${Math.round(value)} °C against its ${SGT_LIMIT} °C limit`} className="flex h-[150px] shrink-0 gap-1.5">
      <div className="relative w-6 overflow-hidden rounded-md border border-line bg-surface2">
        <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: at(value), background: status === "normal" ? SERIES.ambient[mode] : statusHex(status, mode) }} />
        <div className="absolute inset-x-0 border-t-2 border-dashed" style={{ bottom: at(SGT_LIMIT), borderColor: toneHex("bad", mode) }} />
      </div>
      <div className="relative w-14 font-mono text-xs text-muted" aria-hidden="true">
        {[150, 50, 0].map((t) => (
          <span key={t} className="absolute left-0 translate-y-1/2" style={{ bottom: at(t) }}>
            {t} °C
          </span>
        ))}
        <span className="absolute left-0 translate-y-1/2 font-sans text-xs font-medium" style={{ bottom: at(SGT_LIMIT), color: limitInk(mode) }}>
          Limit
        </span>
      </div>
    </div>
  );
}

/**
 * One circuit in the top 10: current against the static rating, with the dynamic rating as the marker.
 * The bullet is HTML, because ten charts this small would be mostly trial watermark.
 */
export function BulletRow({
  ci,
  fr,
  mode,
  selected,
  onPick,
}: {
  ci: number;
  fr: Frame;
  mode: ChartMode;
  selected: boolean;
  onPick: (id: string) => void;
}) {
  const cd = CIRCUITS[ci];
  const v = fr.load[ci];
  const status = loadStatus(v);
  const r = RATING_A[ci];
  const top = r * 1.15;
  const amps = ampsOf(ci, fr.flow[ci]);
  const dyn = r * fr.dlr[SUB_BY_ID[cd.from].region];
  const at = (x: number) => `${Math.max(0, Math.min(100, (x / top) * 100))}%`;
  return (
    <li className={cn("grid grid-cols-1 items-center gap-x-3 gap-y-1 rounded-lg border px-2 py-1.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]", selected ? "border-brand/60 bg-brand/5" : "border-transparent")}>
      <button type="button" onClick={() => onPick(cd.id)} aria-pressed={selected} className="min-w-0 text-left" title={circuitName(cd)}>
        <span className="block truncate text-sm font-medium text-ink">{circuitName(cd)}</span>
        <span className={cn("flex items-center gap-1 text-note tabular-nums", status === "normal" ? "text-muted" : statusText(status))}>
          {status !== "normal" && <StatusIcon status={status} className="size-3" />}
          {fmt(amps)} A, {pctText(v)}%
        </span>
      </button>
      <div
        role="img"
        aria-label={`${circuitName(cd)}: ${fmt(amps)} amps against a static rating of ${fmt(r)} amps and a dynamic rating of ${fmt(dyn)} amps`}
        title={`${fmt(amps)} A, static ${fmt(r)} A, dynamic ${fmt(dyn)} A`}
        className="relative h-5 overflow-hidden rounded-sm bg-[#e3e7ef] dark:bg-[#262b38]"
      >
        <span className="absolute inset-y-0" style={{ left: at(r * 0.9), width: `calc(${at(r)} - ${at(r * 0.9)})`, background: `${toneHex("warn", mode)}66` }} />
        <span className="absolute inset-y-0 right-0" style={{ left: at(r), background: `${toneHex("bad", mode)}57` }} />
        <span className="absolute inset-y-[6px] left-0 rounded-r-sm" style={{ width: at(amps), background: ink(mode) }} />
        <span className="absolute inset-y-[2px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: at(dyn), background: SERIES.dynamic[mode] }} />
      </div>
    </li>
  );
}

// ---------------------------------------------------------------- substation card

export function SubstationCard({ sub, fr, onPickCircuit, circuits }: { sub: Sub; fr: Frame; onPickCircuit: (id: string) => void; circuits: number[] }) {
  const fault = fr.fault[SUB_INDEX[sub.id]];
  const ratio = fault / sub.breaker;
  const faultStatus: Status = ratio > 1 ? "critical" : ratio > 0.9 ? "watch" : "normal";
  const sgts = SGTS.map((g, i) => ({ g, i })).filter(({ g }) => g.sub === sub.id || (sub.level !== "400" && SUB_BY_ID[sub.parent]?.id === g.sub && sub.supply));
  return (
    <div className="grid gap-3 rounded-xl bg-surface2 p-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className={LABEL}>{sub.level} kV substation</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-ink">{sub.name}</p>
        <p className={cn("mt-1 flex items-center gap-1.5 text-note tabular-nums", faultStatus === "normal" ? "text-muted" : statusText(faultStatus))}>
          {faultStatus !== "normal" && <StatusIcon status={faultStatus} className="size-3" />}
          Fault level {fault.toFixed(1)} kA of {sub.breaker} kA
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn(LABEL, "mr-1")}>Transformers</span>
          {sgts.length ? (
            sgts.map(({ g, i }) => {
              const hot = fr.hot[i];
              const st: Status = hot > SGT_LIMIT ? "critical" : "normal";
              return (
                <span key={g.id} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-note tabular-nums text-ink">
                  {st !== "normal" && <StatusIcon status={st} className="size-3" />}
                  {g.name.replace(sub.name.replace(/ (275|132)$/, "") + " ", "")} {Math.round(hot)} °C, {Math.round(fr.sgtLoad[i])}% load
                </span>
              );
            })
          ) : (
            <span className="text-note text-muted">None monitored here</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn(LABEL, "mr-1")}>Circuits</span>
          {circuits.map((ci) => {
            const v = fr.load[ci];
            const st = loadStatus(v);
            const other = CIRCUITS[ci].from === sub.id ? CIRCUITS[ci].to : CIRCUITS[ci].from;
            return (
              <button
                key={ci}
                type="button"
                onClick={() => onPickCircuit(CIRCUITS[ci].id)}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-note tabular-nums text-ink transition hover:border-line-strong"
              >
                {st !== "normal" && <StatusIcon status={st} className="size-3" />}
                {SUB_BY_ID[other].name.replace(/ (275|132)$/, "")}
                {CIRCUITS[ci].n ? ` ${CIRCUITS[ci].n}` : ""} {CIRCUITS[ci].outage ? "open" : `${Math.round(v)}%`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- replay

export function ReplayBar({
  frames,
  cursor,
  playing,
  onCursor,
  onToggle,
}: {
  frames: Frame[];
  cursor: number;
  playing: boolean;
  onCursor: (i: number) => void;
  onToggle: () => void;
}) {
  const fr = frames[cursor];
  const first = frames[0];
  const last = frames[frames.length - 1];
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={playing}
          className={CONTROL}
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
            {playing ? (
              <>
                <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
                <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
              </>
            ) : (
              <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
            )}
          </svg>
          {playing ? "Pause replay" : "Play replay"}
        </button>
        <p className="font-mono text-sm tabular-nums text-ink">{clock(fr.t)}</p>
      </div>
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <span className="sr-only">Replay position</span>
        <span className="font-mono text-note tabular-nums text-muted">{clock(first.t, false)}</span>
        <input
          type="range"
          min={0}
          max={frames.length - 1}
          value={cursor}
          onChange={(e) => onCursor(Number(e.target.value))}
          className="min-w-0 flex-1 accent-[var(--color-brand,#6d4bff)]"
          aria-valuetext={clock(fr.t)}
        />
        <span className="font-mono text-note tabular-nums text-muted">{clock(last.t, false)}</span>
      </label>
    </div>
  );
}

const LINK_CLASS = "underline decoration-dotted underline-offset-2 hover:text-ink";
/** Elexon's licence asks every page that shows BMRS data to carry this statement and link to the licence. */
const BMRS_LICENCE = "https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/";

/** The footnote: what is real, what is simulated, and the sources. */
export function Sources({ sim }: { sim: boolean }) {
  return (
    <p className="text-note text-muted">
      Great Britain&apos;s real grid on {REAL_DATE}, 15 s of the day a second. The network below the national totals is simulated
      {sim ? ", and so is the trip now playing" : ""}. Sources:{" "}
      <a href={SOURCES[0].url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
        {SOURCES[0].name}
      </a>
      ,{" "}
      <a href={SOURCES[1].url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
        {SOURCES[1].name}
      </a>
      <span className="mt-1 block">
        <a href={BMRS_LICENCE} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          Contains BMRS data © Elexon Limited copyright and database right 2026
        </a>
        . Supported by National Energy SO Open Data.
      </span>
    </p>
  );
}
