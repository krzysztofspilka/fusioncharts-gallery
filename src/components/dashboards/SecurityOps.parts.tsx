import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusBadge, StatusIcon, statusText, useChartsReady, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import { CELLS, TACTICS } from "@/components/dashboards/SecurityOps.attack";
import { PROFILE, SEVERITY_LABEL, SOURCES } from "@/components/dashboards/SecurityOps.data";
import { clock, clockS, span, type GNode, type Incident } from "@/components/dashboards/SecurityOps.sim";
import { nodeState } from "@/components/dashboards/SecurityOps.charts";
import { KEV_LAST, kevDate, type KevRow } from "@/components/dashboards/SecurityOps.kev";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

interface MapChartProps {
  map: string;
  label: string;
  height: number;
  build: () => object;
  onChart: (chart: FusionChartInstance) => void;
  onReady: (chart: FusionChartInstance) => void;
}

/** A FusionCharts map with a pixel height. Maps drawn at a percentage height log SVG errors on their first frame. */
export const MapChart = memo(
  function MapChart({ map, label, height, ...rest }: MapChartProps) {
    const ready = useChartsReady(MAP_PACKS, map);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap map={map} label={label} height={height} {...rest} />;
  },
  (a, b) => a.height === b.height && a.label === b.label,
);

function MountedMap({ map, label, height, build, onChart, onReady }: MapChartProps) {
  const [dataSource] = useState(build);
  const latest = useRef({ onChart, onReady });
  useEffect(() => {
    latest.current = { onChart, onReady };
  });
  return (
    <div role="img" aria-label={label} style={{ height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={map}
        type={`maps/${map}`}
        width="100%"
        height={height}
        dataFormat="json"
        dataSource={dataSource}
        onRender={(chart) => {
          latest.current.onChart(chart);
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current.onReady(chart);
          });
        }}
      />
    </div>
  );
}

const GANTT_PACKS: Pack[] = ["gantt"];

interface GanttChartProps {
  label: string;
  height: number;
  version: string;
  /** Receives the measured width, so labels can be placed without overlapping. */
  build: (width: number) => object;
}

/**
 * A Gantt chart drawn at a measured pixel width and redrawn whenever `version` changes. With a percentage width, FusionCharts adds a window
 * resize listener for every Gantt it draws and never removes it, so old instances throw on resize.
 */
export const GanttChart = memo(
  function GanttChart({ label, height, version, ...rest }: GanttChartProps) {
    const box = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
      const el = box.current;
      if (!el) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const observer = new ResizeObserver(([entry]) => {
        clearTimeout(timer);
        const w = Math.floor(entry.contentRect.width);
        timer = setTimeout(() => setWidth(w), 120);
      });
      observer.observe(el);
      return () => {
        observer.disconnect();
        clearTimeout(timer);
      };
    }, []);
    return (
      <div ref={box} role="img" aria-label={label} style={{ height }}>
        {width > 0 ? <MountedGantt key={`${version}-${width}`} width={width} height={height} {...rest} /> : <div className="h-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
      </div>
    );
  },
  (a, b) => a.version === b.version && a.height === b.height && a.label === b.label,
);

/** FusionCharts Gantt charts never finish redrawing after setJSONData, so each change draws a fresh one. */
function MountedGantt({ width, height, build }: Omit<GanttChartProps, "label" | "version"> & { width: number }) {
  const [dataSource] = useState(() => build(width));
  return <FusionRender packs={GANTT_PACKS} type="gantt" width={String(width)} height={String(height)} dataFormat="json" dataSource={dataSource} />;
}

/** One legend entry: a swatch, a line, or the hatch used for techniques with no detection. */
export function Key({ color, label, line, dashed, hatch, shape }: { color: string; label: ReactNode; line?: boolean; dashed?: boolean; hatch?: string; shape?: "star" | "diamond" | "circle" | "triangle" }) {
  let mark: ReactNode;
  if (hatch) {
    mark = (
      <svg width="12" height="10" viewBox="0 0 12 10" className="shrink-0" aria-hidden="true">
        <rect width="12" height="10" rx="1.5" fill={color} />
        <path d="M-1 9 4 -1M3 11 9 -1M7 11 13 -1" stroke={hatch} strokeWidth="1.1" />
      </svg>
    );
  } else if (line) {
    mark = (
      <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
        <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
      </svg>
    );
  } else if (shape) {
    const d = shape === "star" ? "M6 0.8 7.5 4.3 11.2 4.5 8.3 6.9 9.3 10.6 6 8.5 2.7 10.6 3.7 6.9 0.8 4.5 4.5 4.3Z" : shape === "diamond" ? "M6 0.8 11.2 6 6 11.2 0.8 6Z" : shape === "triangle" ? "M6 1 11 10.5 1 10.5Z" : "";
    mark = (
      <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
        {shape === "circle" ? <circle cx="6" cy="6" r="5" fill={color} /> : <path d={d} fill={color} />}
      </svg>
    );
  } else {
    mark = <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
  }
  return (
    <li className="inline-flex items-center gap-1.5">
      {mark}
      {label}
    </li>
  );
}

export function KeyList({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <ul className={cn("mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

export function Reading({ label, value, unit, status, className }: { label: string; value: string; unit?: string; status?: Status | null; className?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className={cn("min-w-0", className)}>
      <p className={cn(LABEL, "truncate")}>{label}</p>
      <p className={cn("mt-0.5 flex items-center gap-1.5 text-lg font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {flagged && <StatusIcon status={status} />}
        {value}
        {unit && <span className="text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- known exploited vulnerabilities */

const BAND_LABEL = ["Critical", "High", "Medium", "Low"];

/** The latest additions to CISA's catalog, newest first, each with its score and federal due date. */
export function KevList({ rows, day, colors }: { rows: KevRow[]; day: number; colors: string[] }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">No additions yet</p>;
  return (
    <ol className="divide-y divide-line" aria-label="Latest additions, newest first">
      {rows.map((r) => {
        const left = r.due - day;
        const due = left > 1 ? `due in ${left} days` : left === 1 ? "due tomorrow" : left === 0 ? "due today" : `due ${kevDate(r.due, false)}`;
        const soon = left >= 0 && left <= 3;
        return (
          <li key={r.id} className="flex items-start justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-mono text-xs text-ink">
                {r.id}
                {r.added === day && <span className="rounded border border-brand/60 px-1 text-[10px] uppercase tracking-wider text-ink">New</span>}
              </p>
              <p className="truncate text-xs text-muted" title={r.product}>
                {r.product}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end gap-1.5 text-xs text-ink">
                <span className="size-2 rounded-sm" style={{ backgroundColor: colors[r.band] }} aria-hidden="true" />
                <span className="font-mono tabular-nums">{r.score.toFixed(1)}</span>
                {BAND_LABEL[r.band]}
              </p>
              <p className={cn("flex items-center justify-end gap-1 text-xs", soon ? statusText("watch") : "text-dim")}>
                {soon && <StatusIcon status="watch" />}
                Added {kevDate(r.added, false)}, {due}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A slider over every day of the replay. */
export function KevScrub({ day, onSeek }: { day: number; onSeek: (day: number) => void }) {
  return (
    <label className="mt-3 flex min-w-0 items-center gap-3">
      <span className={cn(LABEL, "shrink-0")}>{kevDate(0).slice(-8)}</span>
      <input
        type="range"
        min={0}
        max={KEV_LAST}
        value={day}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay date"
        aria-valuetext={kevDate(day)}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--brand)]"
      />
      <span className={cn(LABEL, "shrink-0")}>{kevDate(KEV_LAST).slice(-8)}</span>
    </label>
  );
}

/* ---------------------------------------------------------------- technique detail */

export function TechniqueDetail({ cell, alerts, sourceHealth, incident, onClear, picked, heading }: { cell: number; alerts: number; sourceHealth: number[]; incident: Incident | null; onClear: () => void; picked: boolean; heading: string }) {
  const c = CELLS[cell];
  const p = PROFILE[c.id];
  const linked = incident && incident.cells.includes(cell);
  return (
    <div className="grid gap-4 rounded-xl border border-line p-3.5 sm:grid-cols-2" aria-live="polite">
      <div className="min-w-0">
        <p className={LABEL}>{heading}</p>
        <p className="mt-1 text-sm font-semibold text-ink">
          <span className="font-mono text-xs font-medium text-muted">{c.id}</span> {c.name}
        </p>
        <p className="mt-0.5 text-xs text-muted">{TACTICS[c.tactic].name}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {p.covered ? <StatusBadge status="normal" label="Detection in place" /> : <StatusBadge status="watch" label="No detection" />}
          {p.priority && <span className="inline-flex items-center rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink">Priority</span>}
          {linked && <StatusBadge status="critical" label={`Seen in ${incident.id}`} />}
        </div>
        {picked && (
          <button type="button" onClick={onClear} className={cn(CONTROL, "mt-2")}>
            Clear selection
          </button>
        )}
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Detections</p>
        {p.detections.length ? (
          <ul className="mt-1 space-y-1">
            {p.detections.map((d) => (
              <li key={d} className="truncate font-mono text-xs text-ink" title={d}>
                {d}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs leading-5 text-muted">None. Activity here produces no alert, so it only shows up during an investigation.</p>
        )}
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:col-span-2">
        <div className="min-w-0">
          <p className={LABEL}>Data sources</p>
          <ul className="mt-1 space-y-1">
            {p.sources.map((k) => {
              const blind = sourceHealth[k] < 0.5;
              return (
                <li key={k} className="flex items-center gap-1.5 text-xs text-ink">
                  <StatusIcon status={blind ? "watch" : "normal"} className="size-3" />
                  {SOURCES[k].name}
                  {blind && <span className={statusText("watch")}>feed down</span>}
                </li>
              );
            })}
          </ul>
        </div>
        <Reading label="Alerts today" value={p.covered ? alerts.toLocaleString("en-US") : "None possible"} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- incidents */

const SEV_STATUS: Record<Incident["severity"], Status> = { critical: "critical", high: "watch", medium: "normal", low: "normal" };

export function incidentState(inc: Incident): { word: string; status: Status } {
  if (inc.closed !== null) return { word: "Closed", status: "offline" };
  if (inc.contained !== null) return { word: "Contained", status: "normal" };
  if (inc.confirmed !== null) return { word: inc.severity === "critical" ? "Confirmed" : "Investigating", status: inc.severity === "critical" ? "critical" : "watch" };
  return { word: "Triage", status: "watch" };
}

export function IncidentList({ incidents, selected, onSelect, now }: { incidents: Incident[]; selected: string; onSelect: (id: string) => void; now: number }) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Incidents today, newest first">
      {[...incidents].reverse().map((inc) => {
        const st = incidentState(inc);
        const on = inc.id === selected;
        const clockEnd = inc.contained ?? inc.closed ?? now;
        return (
          <li key={inc.id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(inc.id)}
              className={cn("block w-full rounded-xl border px-3 py-2.5 text-left transition", on ? "border-brand/60 bg-brand/5" : "border-line bg-surface2/40 hover:border-line-strong")}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-ink">{inc.id}</span>
                <StatusBadge status={st.status} label={st.word} />
              </span>
              <span className="mt-1 block text-sm font-medium text-ink">{inc.title}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                <span className={cn("inline-flex items-center gap-1", statusText(SEV_STATUS[inc.severity]))}>
                  <StatusIcon status={SEV_STATUS[inc.severity]} className="size-3" />
                  {SEVERITY_LABEL[inc.severity]}
                </span>
                <span className="tabular-nums">Detected {clock(inc.detected)}</span>
                <span className="tabular-nums">{inc.contained !== null ? `Contained in ${span(clockEnd - inc.detected)}` : `Open ${span(clockEnd - inc.detected)}`}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- containment */

const ACTION: Record<GNode["kind"], { verb: string; effect: string } | null> = {
  host: { verb: "Isolate host", effect: "It keeps only its link to the endpoint agent" },
  account: { verb: "Disable account", effect: "Every session is revoked and sign-in is blocked" },
  external: null,
};

export function Containment({
  incident,
  contained,
  confirming,
  onAsk,
  onCancel,
  onConfirm,
  disabled,
}: {
  incident: Incident;
  contained: Record<string, number>;
  confirming: string | null;
  onAsk: (id: string) => void;
  onCancel: () => void;
  onConfirm: (id: string) => void;
  disabled: boolean;
}) {
  const targets = incident.nodes.filter((n) => ACTION[n.kind] && n.role === "compromised");
  if (!targets.length) return <p className="text-xs text-muted">No hosts or accounts to contain yet</p>;
  return (
    <ul className="flex flex-col gap-2" aria-label="Containment actions">
      {targets.map((n) => {
        const action = ACTION[n.kind]!;
        const st = nodeState(n, contained);
        const done = contained[n.id] !== undefined;
        const asking = confirming === n.id;
        return (
          <li key={n.id} className={cn("rounded-xl border px-3 py-2", asking ? "border-brand/60 bg-brand/5" : "border-line bg-surface2/40")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-medium text-ink">{n.label}</p>
                <p className={cn("mt-0.5 inline-flex items-center gap-1 text-xs", statusText(st.status))}>
                  <StatusIcon status={st.status} className="size-3" />
                  {done ? `${st.word} at ${clock(contained[n.id])}` : st.word}
                </p>
              </div>
              {!done && !asking && (
                <button type="button" onClick={() => onAsk(n.id)} disabled={disabled || incident.closed !== null} className={CONTROL}>
                  {action.verb}
                </button>
              )}
            </div>
            {asking && (
              <div className="mt-2 border-t border-line pt-2" role="group" aria-label={`Confirm: ${action.verb.toLowerCase()} ${n.label}`}>
                <p className="text-xs text-ink">
                  {action.verb} {n.label}?
                </p>
                <p className="mt-0.5 text-xs text-muted">{action.effect}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => onConfirm(n.id)} className={cn(CONTROL, "border-brand bg-brand text-white")}>
                    Confirm
                  </button>
                  <button type="button" onClick={onCancel} className={CONTROL}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- replay */

export function ReplayBar({
  index,
  count,
  time,
  playing,
  onToggle,
  onSeek,
  onLive,
  from,
  to,
}: {
  index: number;
  count: number;
  time: number;
  playing: boolean;
  onToggle: () => void;
  onSeek: (i: number) => void;
  onLive: () => void;
  from: number;
  to: number;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-brand/40 bg-surface px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onToggle} aria-pressed={!playing} className={CONTROL}>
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
          {playing ? "Pause" : "Play"}
        </button>
        <p className="font-mono text-sm tabular-nums text-ink">
          <span className="sr-only">Replay position </span>
          {clockS(time)}
        </p>
      </div>
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cn(LABEL, "shrink-0")}>{clock(from)}</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, count - 1)}
          value={index}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Replay position"
          aria-valuetext={clockS(time)}
          className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--brand)]"
        />
        <span className={cn(LABEL, "shrink-0")}>{clock(to)}</span>
      </label>
      <button type="button" onClick={onLive} className={CONTROL}>
        Back to live
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- small tables */

export function SourceRows({ eps, health, colors }: { eps: number[]; health: number[]; colors: string[] }) {
  return (
    <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-1.5 text-xs min-[420px]:grid-cols-2" aria-label="Events a second by source">
      {SOURCES.map((src, i) => {
        const blind = health[i] < 0.5;
        return (
          <li key={src.id} className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: colors[i] }} aria-hidden="true" />
            <span className="text-muted">{src.name}</span>
            <span className="ml-auto font-mono tabular-nums text-ink">{(eps[i] / 1000).toFixed(1)}k</span>
            {blind ? <StatusBadge status="watch" label="Blind spot" /> : <span className="sr-only">Normal</span>}
          </li>
        );
      })}
    </ul>
  );
}
