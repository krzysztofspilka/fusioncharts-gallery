"use client";

import { type ReactNode } from "react";
import { CONTROL, Sparkline, StatusBadge, TimeSeriesChart, TONE_TEXT, type Status, type Tone } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CRUSHERS, MINES, PITS, SHOVELS, TRUCKS } from "@/components/dashboards/AutonomousMine.geo";
import {
  clock,
  MAP_LABEL,
  mapStateIndex,
  MAP_STATES,
  type MineSim,
  QUEUE_WATCH,
  type Sample,
  scoreStatus,
  sensorScore,
  SENSORS,
  shovelBlocked,
} from "@/components/dashboards/AutonomousMine.sim";
import { STATE_COLOR, STATE_SHAPE, tonnesSchema, tonnesSource } from "@/components/dashboards/AutonomousMine.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/* Keys ----------------------------------------------------------------------------------------- */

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

export function Keys({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)}>
      {children}
    </ul>
  );
}

/** The marker a truck state uses on the map, drawn the same way for the legend. */
function StateMark({ state, mode, size = 12 }: { state: (typeof MAP_STATES)[number]; mode: ChartMode; size?: number }) {
  const shape = STATE_SHAPE[state];
  const color = STATE_COLOR[state][mode];
  const c = size / 2;
  const r = size / 2 - 1.2;
  const poly = (sides: number, angle: number) =>
    Array.from({ length: sides }, (_, k) => {
      const a = ((angle + (360 / sides) * k) * Math.PI) / 180;
      return `${(c + r * Math.cos(a)).toFixed(2)},${(c - r * Math.sin(a)).toFixed(2)}`;
    }).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true">
      {shape.sides === 0 ? (
        <circle cx={c} cy={c} r={r - (shape.hollow ? 0.8 : 0)} fill={shape.hollow ? "none" : color} stroke={color} strokeWidth={shape.hollow ? 1.8 : 0} />
      ) : (
        <polygon points={poly(shape.sides, shape.angle)} fill={color} />
      )}
    </svg>
  );
}

export function MapLegend({ mode }: { mode: ChartMode }) {
  return (
    <ul aria-label="Map key" className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted">
      {MAP_STATES.map((st) => (
        <li key={st} className="inline-flex items-center gap-1.5">
          <StateMark state={st} mode={mode} />
          {MAP_LABEL[st]}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink" />
        </svg>
        Shovel
      </li>
      <li className="inline-flex items-center gap-1.5">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="text-ink">
          <polygon points="6,0.8 10.5,3.4 10.5,8.6 6,11.2 1.5,8.6 1.5,3.4" fill="currentColor" />
        </svg>
        Crusher
      </li>
    </ul>
  );
}

function Reading({ label, value, unit, tone, className }: { label: string; value: string; unit?: string; tone?: Tone | null; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/* Site filter ---------------------------------------------------------------------------------- */

export function SiteFilter({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const options = [{ value: "all", label: "All sites" }, ...MINES.map((m, i) => ({ value: String(i), label: m.name }))];
  const current = value === null ? "all" : String(value);
  const set = (v: string) => onChange(v === "all" ? null : Number(v));
  return (
    <label className="flex items-center gap-2">
      <span className={LABEL}>Site</span>
      <select value={current} onChange={(e) => set(e.target.value)} className={cn(CONTROL, "pr-2")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* Replay --------------------------------------------------------------------------------------- */

export function ReplayBar({ index, max, label, playing, onScrub, onToggle }: { index: number; max: number; label: string; playing: boolean; onScrub: (i: number) => void; onToggle: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface2 px-3 py-2">
      <button type="button" onClick={onToggle} className={CONTROL} aria-pressed={playing}>
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <label className="flex min-w-[180px] flex-1 items-center gap-3 text-xs text-muted">
        <span className="whitespace-nowrap">8 h ago</span>
        <span className="sr-only">Replay position</span>
        <input type="range" min={0} max={max} value={index} onChange={(e) => onScrub(Number(e.target.value))} className="w-full accent-brand" />
        <span className="whitespace-nowrap">Now</span>
      </label>
      <span className="font-mono text-xs tabular-nums text-ink">{label}</span>
    </div>
  );
}

/* Detail card ---------------------------------------------------------------------------------- */

const STATE_STATUS: Record<string, Status> = { fault: "critical", stopped: "watch" };

export function TruckDetail({ sim, i, mode, onClose, onShovel }: { sim: MineSim; i: number; mode: ChartMode; onClose: () => void; onShovel: (si: number) => void }) {
  const tr = sim.trucks[i];
  const ref = TRUCKS[i];
  const k = mapStateIndex(tr);
  const state = k >= 0 ? MAP_STATES[k] : null;
  const word = tr.st === "maint" ? "In the workshop" : state ? MAP_LABEL[state] : "";
  const status: Status = state && STATE_STATUS[state] ? STATE_STATUS[state] : "normal";
  return (
    <div className="flex flex-col gap-3">
      <DetailHead title={`Truck ${ref.name}`} sub={`${MINES[ref.mine].name}, works shovel ${SHOVELS[ref.shovel].def.short}`} onClose={onClose} />
      <div className="flex flex-wrap items-center gap-2">
        {state && <StateMark state={state} mode={mode} />}
        <span className="text-sm font-medium text-ink">{word}</span>
        {status !== "normal" && <StatusBadge status={status} label={tr.st === "fault" ? tr.why || "Fault" : tr.stop === 2 ? "Manned vehicle" : "Behind a fault"} />}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Reading label="Payload" value={tr.payload > 0 ? String(Math.round(tr.payload)) : "Empty"} unit={tr.payload > 0 ? "t" : undefined} />
        <Reading label="Last cycle" value={tr.last[0] ? tr.last[0].total.toFixed(0) : "-"} unit="min" />
      </div>
      <div>
        <p className={cn(LABEL, "mb-1")}>Sensor feed</p>
        <ul className="flex flex-col gap-1.5">
          {SENSORS.map((x) => {
            const v = tr[x.key];
            const st = scoreStatus(sensorScore(x.key, v));
            const spark = tr.sens.map((p) => (x.key === "eng" ? p.e : x.key === "tyre" ? p.p : p.v));
            return (
              <li key={x.key} className="grid grid-cols-[1fr_auto] items-center gap-x-2 rounded-lg bg-surface2/70 px-2.5 py-1.5">
                <span className="text-xs text-muted">{x.label}</span>
                <span className="flex items-center gap-1.5 text-sm tabular-nums text-ink">
                  {x.key === "vib" ? v.toFixed(1) : Math.round(v)}
                  <span className="text-[11px] text-dim">{x.unit}</span>
                  {st !== "normal" && <StatusBadge status={st} />}
                </span>
                <Sparkline values={spark} status={st} className="col-span-2 h-5" />
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <p className={cn(LABEL, "mb-1")}>Cycle history</p>
        {tr.last.length === 0 ? (
          <p className="text-xs text-muted">No complete cycle since it left the workshop</p>
        ) : (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-left text-dim">
                <th className="py-0.5 font-normal">Ended</th>
                <th className="py-0.5 text-right font-normal">Cycle</th>
                <th className="py-0.5 text-right font-normal">Payload</th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {tr.last.map((c) => (
                <tr key={c.t} className="border-t border-line">
                  <td className="py-1">{clock(c.t)}</td>
                  <td className="py-1 text-right">{c.total.toFixed(0)} min</td>
                  <td className="py-1 text-right">{Math.round(c.payload)} t</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <button type="button" className={cn(CONTROL, "self-start")} onClick={() => onShovel(ref.shovel)}>
        Open shovel {SHOVELS[ref.shovel].def.short}
      </button>
    </div>
  );
}

export function ShovelDetail({ sim, si, samples, onClose, onReroute, canAct }: { sim: MineSim; si: number; samples: Sample[]; onClose: () => void; onReroute: () => void; canAct: boolean }) {
  const ref = SHOVELS[si];
  const sh = sim.shovels[si];
  const q = sh.queue.length + sh.held.length;
  const deep = !!PITS[ref.mine].shovels[ref.local].routes[1];
  const blocked = shovelBlocked(sim, si);
  const assigned = TRUCKS.filter((x) => x.shovel === si).length;
  const qStatus: Status = q > QUEUE_WATCH ? "watch" : "normal";
  return (
    <div className="flex flex-col gap-3">
      <DetailHead title={`Shovel ${ref.name}`} sub={`${MINES[ref.mine].name}, ${ref.def.ore ? `ore at ${ref.def.fe.toFixed(1)}% Fe` : "waste"}`} onClose={onClose} />
      <div className="grid grid-cols-2 gap-3">
        <Reading label="Queue" value={String(q)} unit={q === 1 ? "truck" : "trucks"} tone={q > QUEUE_WATCH ? "warn" : null} />
        <Reading label="Loading rate" value={Math.round(sh.rate).toLocaleString("en-US")} unit="t/h" />
        <Reading label="Utilization" value={String(Math.round(sh.util * 100))} unit="%" />
        <Reading label="Trucks" value={String(assigned)} unit="assigned" />
      </div>
      {qStatus !== "normal" && <StatusBadge status="watch" label={`Queue above ${QUEUE_WATCH} trucks`} className="self-start" />}
      {sh.held.length > 0 && <p className="text-xs text-muted">{sh.held.length} loaded {sh.held.length === 1 ? "truck waits" : "trucks wait"} for the road to open</p>}
      <div>
        <p className={cn(LABEL, "mb-1")}>Queue, last hour</p>
        <Sparkline values={samples.map((p) => p.queue[si])} status={qStatus} className="h-8" />
      </div>
      <div>
        <p className={cn(LABEL, "mb-1")}>Loading rate, last hour</p>
        <Sparkline values={samples.map((p) => p.rate[si])} className="h-8" />
      </div>
      {deep && (
        <div className="rounded-xl border border-line p-2.5">
          <p className="text-xs text-muted">
            Route: <span className="font-medium text-ink">{sh.route === 0 ? "main ramp" : "south ramp"}</span>
          </p>
          {blocked && <StatusBadge status="critical" label="Route blocked" className="mt-1.5" />}
          <button type="button" onClick={onReroute} disabled={!canAct} className={cn(CONTROL, "mt-2")}>
            {sh.route === 0 ? "Reroute via south ramp" : "Back to main ramp"}
          </button>
        </div>
      )}
    </div>
  );
}

function DetailHead({ title, sub, onClose }: { title: string; sub: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{sub}</p>
      </div>
      <button type="button" onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:text-ink" aria-label="Close details">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}

/** With nothing picked: the pit's shovels, so a keyboard user can open any of them. */
export function PitSummary({ sim, pit, onShovel, onTruck }: { sim: MineSim; pit: number; onShovel: (si: number) => void; onTruck: (i: number) => void }) {
  const shovels = SHOVELS.map((x, si) => ({ x, si })).filter(({ x }) => x.mine === pit);
  const trucks = TRUCKS.map((x, i) => ({ x, i })).filter(({ x }) => x.mine === pit);
  const working = trucks.filter(({ i }) => sim.trucks[i].st !== "maint" && sim.trucks[i].st !== "fault").length;
  const crushers = CRUSHERS.map((c, ci) => ({ c, ci })).filter(({ c }) => c.mine === pit);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-semibold text-ink">{MINES[pit].name} shovels</p>
        <p className="text-xs text-muted">Click a truck or shovel on the map for details</p>
      </div>
      <ul className="grid grid-cols-2 gap-1.5" aria-label="Shovels">
        {shovels.map(({ x, si }) => {
          const sh = sim.shovels[si];
          const q = sh.queue.length + sh.held.length;
          const blocked = shovelBlocked(sim, si);
          const st: Status = blocked ? "critical" : q > QUEUE_WATCH ? "watch" : "normal";
          return (
            <li key={si}>
              <button type="button" onClick={() => onShovel(si)} className="flex w-full flex-col items-start rounded-lg border border-line px-2.5 py-1.5 text-left transition hover:border-line-strong">
                <span className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-medium text-ink">{x.def.short}</span>
                  {st !== "normal" && <StatusBadge status={st} label={blocked ? "Blocked" : "Queue"} />}
                </span>
                <span className="text-[11px] text-dim">
                  {x.def.ore ? "Ore" : "Waste"}, queue {q}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <label className="flex flex-col gap-1">
        <span className={LABEL}>Open a truck</span>
        <select className={cn(CONTROL, "w-full")} value="" onChange={(e) => e.target.value !== "" && onTruck(Number(e.target.value))}>
          <option value="">Choose a truck</option>
          {trucks.map(({ x, i }) => {
            const k = mapStateIndex(sim.trucks[i]);
            return (
              <option key={i} value={i}>
                {x.name}, {k >= 0 ? MAP_LABEL[MAP_STATES[k]].toLowerCase() : "in the workshop"}
              </option>
            );
          })}
        </select>
      </label>
      <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3">
        <div>
          <dt className={LABEL}>Trucks working</dt>
          <dd className="mt-0.5 text-lg font-light tabular-nums text-ink">
            {working}
            <span className="ml-1 text-xs text-dim">of {trucks.length}</span>
          </dd>
        </div>
        {crushers.map(({ c, ci }, k) => (
          <div key={c.name}>
            <dt className={LABEL}>Crusher {k + 1}</dt>
            <dd className="mt-0.5 text-lg font-light tabular-nums text-ink">
              {Math.round(sim.crush[ci]).toLocaleString("en-US")}
              <span className="ml-1 text-xs text-dim">t/h</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* Tonnes against plan, on the kit's FusionTime chart. */

export function TonnesChart({
  rows,
  dataKey,
  mine,
  now,
  mode,
  narrow,
  label,
}: {
  rows: () => (string | number | null)[][];
  dataKey: string;
  mine: number | null;
  now: number | null;
  mode: ChartMode;
  narrow: boolean;
  label: string;
}) {
  return (
    <TimeSeriesChart
      label={label}
      className="h-[260px] w-full sm:h-[290px]"
      mountKey={`${mode}-${narrow}-${mine}`}
      dataKey={dataKey}
      build={() => makeDataTable(rows(), tonnesSchema(mine)).then((table) => tonnesSource(table, mine, mode, narrow, now))}
    />
  );
}

/** A stockpile's fill against port capacity as an upright bar. HTML, because a cylinder this small would be mostly trial watermark. */
export function StockBar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div role="img" aria-label={label} className="mt-1.5 flex h-[130px] w-full justify-center gap-1.5">
      <div className="relative w-8 overflow-hidden rounded-md border border-line bg-surface2">
        <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: `${pct}%`, background: color }} />
      </div>
      <div className="flex flex-col justify-between py-0.5 font-mono text-[10px] text-dim" aria-hidden="true">
        <span>{Math.round(max / 1000)}</span>
        <span>0 kt</span>
      </div>
    </div>
  );
}
