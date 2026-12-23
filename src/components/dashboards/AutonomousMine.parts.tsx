import { type ReactNode } from "react";
import { CONTROL, StatusBadge, TimeSeriesChart, TONE_TEXT, type Status, type Tone } from "@/components/dashboards/kit";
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
  scoreStatus,
  sensorScore,
  SENSORS,
  shovelBlocked,
} from "@/components/dashboards/AutonomousMine.sim";
import { STATE_COLOR, STATE_SHAPE, tonnesSchema, tonnesSource } from "@/components/dashboards/AutonomousMine.charts";

const LABEL = "text-[13px] text-muted";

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
    <ul aria-label={label} className={cn("flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted", className)}>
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

/** The truck states on the map now. Shovels and crushers carry their own labels on the map. */
export function MapLegend({ mode, states }: { mode: ChartMode; states: ReadonlySet<number> }) {
  return (
    <ul aria-label="Map key" className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-muted">
      {MAP_STATES.filter((_, k) => states.has(k)).map((st) => (
        <li key={st} className="inline-flex items-center gap-1.5">
          <StateMark state={st} mode={mode} />
          {MAP_LABEL[st]}
        </li>
      ))}
    </ul>
  );
}

function Reading({ label, value, unit, tone, className }: { label: string; value: string; unit?: string; tone?: Tone | null; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-[1.75rem] font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-sm text-muted">{unit}</span>}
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
    <select aria-label="Site" value={current} onChange={(e) => set(e.target.value)} className={CONTROL}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
    </select>
  );
}

/* Replay --------------------------------------------------------------------------------------- */

export function ReplayBar({ index, max, label, playing, onScrub, onToggle }: { index: number; max: number; label: string; playing: boolean; onScrub: (i: number) => void; onToggle: () => void }) {
  return (
    <section aria-label="Replay" className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:px-5">
      <button type="button" onClick={onToggle} className={CONTROL} aria-pressed={playing}>
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <label className="flex min-w-[180px] flex-1 items-center gap-3 text-[13px] text-muted">
        <span className="whitespace-nowrap">8 h ago</span>
        <span className="sr-only">Replay position</span>
        <input type="range" min={0} max={max} value={index} onChange={(e) => onScrub(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-[#6d4bff]" />
        <span className="whitespace-nowrap">Now</span>
      </label>
      <span className="text-[13px] tabular-nums text-ink">{label}</span>
    </section>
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
        <p className={cn(LABEL, "mb-1")}>Sensors</p>
        <ul className="flex flex-col gap-1.5">
          {SENSORS.map((x) => {
            const v = tr[x.key];
            const st = scoreStatus(sensorScore(x.key, v));
            return (
              <li key={x.key} className="flex items-center justify-between gap-2 border-t border-line pt-1.5 text-sm">
                <span className="text-muted">{x.label}</span>
                <span className="flex items-center gap-1.5 tabular-nums text-ink">
                  {st !== "normal" && <StatusBadge status={st} />}
                  {x.key === "vib" ? v.toFixed(1) : Math.round(v)}
                  <span className="text-[13px] text-muted">{x.unit}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <p className={cn(LABEL, "mb-1")}>Cycle history</p>
        {tr.last.length === 0 ? (
          <p className="text-sm text-muted">No complete cycle since it left the workshop</p>
        ) : (
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-[13px] text-muted">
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

export function ShovelDetail({ sim, si, onClose, onReroute, canAct }: { sim: MineSim; si: number; onClose: () => void; onReroute: () => void; canAct: boolean }) {
  const ref = SHOVELS[si];
  const sh = sim.shovels[si];
  const q = sh.queue.length + sh.held.length;
  const deep = !!PITS[ref.mine].shovels[ref.local].routes[1];
  const blocked = shovelBlocked(sim, si);
  const assigned = TRUCKS.filter((x) => x.shovel === si).length;
  return (
    <div className="flex flex-col gap-3">
      <DetailHead title={`Shovel ${ref.name}`} sub={`${MINES[ref.mine].name}, ${ref.def.ore ? `ore at ${ref.def.fe.toFixed(1)}% Fe` : "waste"}`} onClose={onClose} />
      <div className="grid grid-cols-2 gap-3">
        <Reading label="Queue" value={String(q)} unit={q === 1 ? "truck" : "trucks"} tone={q > QUEUE_WATCH ? "warn" : null} />
        <Reading label="Loading rate" value={Math.round(sh.rate).toLocaleString("en-US")} unit="t/h" />
        <Reading label="Utilization" value={String(Math.round(sh.util * 100))} unit="%" />
        <Reading label="Trucks" value={String(assigned)} unit="assigned" />
      </div>
      {sh.held.length > 0 && <p className="text-sm text-muted">{sh.held.length} loaded {sh.held.length === 1 ? "truck waits" : "trucks wait"} for the road to open</p>}
      {deep && (
        <div className="rounded-xl border border-line p-2.5">
          <p className="text-sm text-muted">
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
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        <p className="text-[13px] text-muted">{sub}</p>
      </div>
      <button type="button" onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:text-ink" aria-label="Close details">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}

/** With nothing picked: the pit's shovels and crushers, so a keyboard user can open any shovel or truck. */
export function PitSummary({ sim, pit, onShovel, onTruck }: { sim: MineSim; pit: number; onShovel: (si: number) => void; onTruck: (i: number) => void }) {
  const shovels = SHOVELS.map((x, si) => ({ x, si })).filter(({ x }) => x.mine === pit);
  const trucks = TRUCKS.map((x, i) => ({ x, i })).filter(({ x }) => x.mine === pit);
  const crushers = CRUSHERS.map((c, ci) => ({ c, ci })).filter(({ c }) => c.mine === pit);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] font-semibold text-ink">Shovels</p>
      <ul className="grid grid-cols-2 gap-1.5" aria-label="Shovels">
        {shovels.map(({ x, si }) => {
          const sh = sim.shovels[si];
          const q = sh.queue.length + sh.held.length;
          const blocked = shovelBlocked(sim, si);
          const st: Status = blocked ? "critical" : q > QUEUE_WATCH ? "watch" : "normal";
          return (
            <li key={si}>
              <button type="button" onClick={() => onShovel(si)} title={`Open shovel ${x.def.short}`} className="flex w-full flex-col items-start rounded-lg border border-line px-2.5 py-1.5 text-left transition hover:border-line-strong">
                <span className="flex w-full items-center justify-between gap-1">
                  <span className="text-sm font-medium text-ink">{x.def.short}</span>
                  {st !== "normal" && <StatusBadge status={st} label={blocked ? "Blocked" : "Queue"} />}
                </span>
                <span className="text-[13px] text-muted">
                  {x.def.ore ? "Ore" : "Waste"}, queue {q}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <select aria-label="Open a truck" title="Open a truck's detail" className={cn(CONTROL, "w-full")} value="" onChange={(e) => e.target.value !== "" && onTruck(Number(e.target.value))}>
        <option value="">Open a truck</option>
        {trucks.map(({ x, i }) => {
          const k = mapStateIndex(sim.trucks[i]);
          return (
            <option key={i} value={i}>
              {x.name}, {k >= 0 ? MAP_LABEL[MAP_STATES[k]].toLowerCase() : "in the workshop"}
            </option>
          );
        })}
      </select>
      <div className="grid grid-cols-2 gap-3 border-t border-line pt-3">
        {crushers.map(({ c, ci }, k) => (
          <Reading key={c.name} label={`Crusher ${k + 1}`} value={Math.round(sim.crush[ci]).toLocaleString("en-US")} unit="t/h" />
        ))}
      </div>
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
      <div className="flex flex-col justify-between py-0.5 text-xs text-muted" aria-hidden="true">
        <span>{Math.round(max / 1000)}</span>
        <span>0 kt</span>
      </div>
    </div>
  );
}
