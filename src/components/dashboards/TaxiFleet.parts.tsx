import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, fmtInt, StatusBadge, StatusIcon, statusText, toneHex, type Status } from "@/components/dashboards/kit";
import { C, CAR_KEYS, CAR_LABELS, safetyStatus, SAFETY_BANDS, ZONE_STEPS, zoneColor } from "@/components/dashboards/TaxiFleet.charts";
import { CAR_STEP, clock, DAY_LABEL, MIN, type NearCar, type Shift, type Waiting } from "@/components/dashboards/TaxiFleet.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

type Shape = "square" | "hex" | "circle" | "triangle" | "diamond" | "ring" | "line" | "dash" | "octagon";

function Mark({ color, shape, stroke }: { color: string; shape: Shape; stroke?: string }) {
  if (shape === "square") return <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
  if (shape === "line" || shape === "dash")
    return (
      <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
        <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={shape === "dash" ? "3 2.5" : undefined} strokeLinecap="round" />
      </svg>
    );
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
      {shape === "hex" && <path d="M6 .6 10.7 3.3v5.4L6 11.4 1.3 8.7V3.3Z" fill={color} stroke={stroke} strokeWidth={stroke ? 0.8 : 0} />}
      {shape === "circle" && <circle cx="6" cy="6" r="3.6" fill={color} />}
      {shape === "ring" && <circle cx="6" cy="6" r="3.4" fill="none" stroke={color} strokeWidth="1.6" />}
      {shape === "triangle" && <path d="M6 1.8 10.6 10H1.4Z" fill={color} />}
      {shape === "diamond" && <path d="M6 1.2 10.8 6 6 10.8 1.2 6Z" fill={color} />}
      {shape === "octagon" && <path d="M4 1h4l3 3v4l-3 3H4L1 8V4Z" fill={color} />}
    </svg>
  );
}

export function Key({ color, label, shape = "square", value, stroke }: { color: string; label: string; shape?: Shape; value?: string; stroke?: string }) {
  return (
    <li className="inline-flex min-w-0 items-center gap-1.5">
      <Mark color={color} shape={shape} stroke={stroke} />
      <span className="truncate">{label}</span>
      {value !== undefined && <span className="tabular-nums text-ink">{value}</span>}
    </li>
  );
}

/** A live number with its line or swatch, used as a chart legend. */
export function Reading({ color, label, value, unit, status, shape = "line" }: { color?: string; label: string; value: string; unit?: string; status?: Status; shape?: Shape }) {
  const flagged = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {color && <Mark color={color} shape={shape} />}
        {flagged && <StatusIcon status={status} className="size-3" />}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-none tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/** What the hexagons and car marks on the map mean. */
export function MapLegend({ mode, showCars, counts }: { mode: ChartMode; showCars: boolean; counts: number[] | null }) {
  return (
    <div className="flex flex-col gap-3 text-xs text-muted">
      <div className="min-w-0">
        <p className={LABEL}>Demand ÷ free cars</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1" aria-label="Zone colours">
          {ZONE_STEPS.map((s) => (
            <li key={s.label} className="inline-flex items-center gap-1.5">
              <Mark color={zoneColor(s.upTo === Infinity ? 99 : s.upTo - 0.01, mode)} shape="hex" stroke={mode === "dark" ? "#454e63" : "#b8c1d1"} />
              {s.status !== "normal" && <StatusIcon status={s.status} className="size-3" />}
              <span className={s.status !== "normal" ? statusText(s.status) : undefined}>
                {s.label}
                {s.status !== "normal" && `, ${s.status === "watch" ? "Watch" : "Critical"}`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {showCars && (
        <div className="min-w-0 shrink-0">
          <p className={LABEL}>Simulated cars, one mark per {CAR_STEP}</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1" aria-label="Car marks">
            {CAR_KEYS.map((k, i) => (
              <Key key={k} color={C[k][mode]} label={CAR_LABELS[i]} shape={i === 0 ? "circle" : i === 1 ? "triangle" : i === 2 ? "diamond" : "ring"} value={counts ? fmtInt(counts[i]) : undefined} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const fmtWait = (seconds: number) => {
  const s = Math.round(seconds);
  return s < 60 ? `${s} s` : `${Math.floor(s / MIN)} min ${String(s % MIN).padStart(2, "0")} s`;
};

/** The selected zone: its open requests, the nearest free cars and the repositioning tool. */
export function ZoneCard({
  name,
  district,
  ratio,
  status,
  queue,
  near,
  free,
  incoming,
  moveN,
  onMoveN,
  etaNow,
  etaAfter,
  onSend,
  sendable,
  moved,
  liveNote,
  real,
}: {
  name: string;
  district: string;
  ratio: number;
  status: Status;
  queue: { total: number; items: Waiting[] };
  near: NearCar[];
  free: number;
  incoming: number;
  moveN: number;
  onMoveN: (n: number) => void;
  etaNow: number;
  etaAfter: number;
  onSend: () => void;
  sendable: boolean;
  moved: string | null;
  liveNote: string | null;
  /** Recorded trips from this zone: pickups so far, with the day's average fare, card tip and miles. */
  real: { pickups: number; fare: number; tip: number; miles: number };
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
      <div className="flex flex-wrap items-start justify-between gap-2 md:col-span-3">
        <div className="min-w-0">
          <p className="text-base font-semibold text-ink">{name}</p>
          <p className="text-xs text-muted">{district}</p>
        </div>
        <StatusBadge status={status} label={`${ratio >= 9.95 ? "Over 10" : ratio.toFixed(1)} demand ÷ free cars`} />
      </div>
      {liveNote && <p className="text-xs text-muted md:col-span-3">{liveNote}</p>}
      <section aria-labelledby={`${id}-real`} className="md:col-span-3">
        <h4 id={`${id}-real`} className={LABEL}>
          Real trips from here, {DAY_LABEL}
        </h4>
        <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          <RealStat label="Pickups so far" value={fmtInt(real.pickups)} />
          <RealStat label="Average fare" value={`$${real.fare.toFixed(2)}`} />
          <RealStat label="Card tip" value={`${Math.round(real.tip)}%`} />
          <RealStat label="Average trip" value={`${real.miles.toFixed(1)} mi`} />
        </dl>
      </section>

      <section aria-labelledby={`${id}-q`}>
        <div className="flex items-baseline justify-between gap-2">
          <h4 id={`${id}-q`} className={LABEL}>
            Open requests
          </h4>
          <span className="font-mono text-xs tabular-nums text-ink">{fmtInt(queue.total)}</span>
        </div>
        {queue.items.length === 0 ? (
          <p className="mt-1.5 text-xs text-muted">Every request here has a car</p>
        ) : (
          <ol className="mt-1.5 divide-y divide-line text-xs">
            {queue.items.map((r) => {
              const late = r.waited > 5 * MIN;
              return (
                <li key={r.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="min-w-0 truncate text-muted">
                    To {r.dest}
                    {r.corp && <span className="ml-1.5 rounded bg-surface2 px-1 py-px text-[10px] text-ink">{r.corp}</span>}
                  </span>
                  <span className={cn("inline-flex shrink-0 items-center gap-1 font-mono tabular-nums", late ? statusText("watch") : "text-ink")}>
                    {late && <StatusIcon status="watch" className="size-3" />}
                    {fmtWait(r.waited)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby={`${id}-n`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h4 id={`${id}-n`} className={LABEL}>
            Nearest free cars
          </h4>
          <span className="text-xs text-muted">
            {free} here, {incoming} on the way
          </span>
        </div>
        {near.length === 0 ? (
          <p className="mt-1.5 text-xs text-muted">No free car nearby</p>
        ) : (
          <ol className="mt-1.5 divide-y divide-line text-xs">
            {near.map((c) => (
              <li key={c.car} className="flex items-center justify-between gap-2 py-1.5">
                <span className="min-w-0 truncate text-muted">
                  <span className="text-ink">{c.name}</span> {c.driver}
                  {c.ev && <span className="ml-1.5 text-dim">EV {Math.round(c.battery)}%</span>}
                </span>
                <span className="shrink-0 font-mono tabular-nums text-ink">{c.eta.toFixed(0)} min</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby={`${id}-r`} className="rounded-xl border border-line bg-surface2/40 p-3">
        <h4 id={`${id}-r`} className="text-sm font-medium text-ink">
          Reposition cars here
        </h4>
        <div className="mt-2 flex items-center gap-3">
          <input
            id={`${id}-n-input`}
            type="range"
            min={10}
            max={200}
            step={10}
            value={moveN}
            onChange={(e) => onMoveN(Number(e.target.value))}
            aria-label="Cars to move"
            aria-valuetext={`${moveN} cars`}
            className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
          />
          <output htmlFor={`${id}-n-input`} className="w-16 shrink-0 text-right font-mono text-sm tabular-nums text-ink">
            {moveN} cars
          </output>
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <dt className="text-[11px] text-muted">Predicted ETA now</dt>
            <dd className="font-mono text-lg tabular-nums text-ink">{etaNow.toFixed(0)} min</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">With {moveN} more cars</dt>
            <dd className={cn("font-mono text-lg tabular-nums", etaAfter < etaNow - 0.5 ? statusText("normal") : "text-ink")}>{etaAfter.toFixed(0)} min</dd>
          </div>
        </dl>
        <button type="button" onClick={onSend} disabled={!sendable} className={cn(CONTROL, "mt-2 w-full justify-center")}>
          Send {moveN} cars
        </button>
        {moved && <p className="mt-2 text-xs text-muted">{moved}</p>}
      </section>
    </div>
  );
}

function RealStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="font-mono text-sm tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** A driver's shift so far. */
export function ShiftCard({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const st = safetyStatus(shift.safetyScore);
  const rows: [string, ReactNode][] = [
    ["Trips today", fmtInt(shift.trips)],
    ["Earnings", `$${fmtInt(shift.earnings)}`],
    ["Rating today", `${shift.rating.toFixed(2)} from ${fmtInt(shift.ratings)}`],
    ["Lifetime rating", shift.lifetime.toFixed(2)],
    ["Acceptance", `${shift.accept.toFixed(0)}%`],
    ["Safety events today", fmtInt(shift.safetyEvents)],
    ["Hours online", shift.hours.toFixed(1)],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface2/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{shift.name}</p>
          <p className="text-xs text-muted">
            {shift.vehicle}
            {shift.ev ? `, EV at ${Math.round(shift.battery)}%` : ""}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {shift.state} in {shift.zone}
          </p>
        </div>
        <button type="button" onClick={onClose} className="min-h-8 shrink-0 rounded-md px-2 text-xs text-muted underline underline-offset-2 hover:text-ink">
          Close
        </button>
      </div>
      <StatusBadge status={st} label={`Safety score ${shift.safetyScore}`} className="self-start" />
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="truncate text-[11px] text-muted">{k}</dt>
            <dd className="font-mono text-sm tabular-nums text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function SafetyKey({ mode }: { mode: ChartMode }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Bubble colours">
      {SAFETY_BANDS.map((b) => (
        <li key={b.label} className="inline-flex items-center gap-1.5">
          <Mark color={b.status === "normal" ? C.free[mode] : b.status === "watch" ? (mode === "dark" ? "#f5a623" : "#e08e0b") : mode === "dark" ? "#ff5d6c" : "#e5384c"} shape="circle" />
          {b.status !== "normal" && <StatusIcon status={b.status} className="size-3" />}
          {b.label}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">Bubble size is trips today</li>
    </ul>
  );
}

export function ReplayBar({ cursor, from, to, playing, onToggle, onSeek }: { cursor: number; from: number; to: number; playing: boolean; onToggle: () => void; onSeek: (t: number) => void }) {
  const ago = Math.max(0, Math.round((to - cursor) / MIN));
  const atEnd = to - cursor < 30;
  return (
    <section aria-label="Replay" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5">
      <button type="button" onClick={onToggle} aria-pressed={playing} className={CONTROL}>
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
        {playing ? "Pause replay" : atEnd ? "Replay again" : "Play replay"}
      </button>
      <input
        type="range"
        min={from}
        max={to}
        step={MIN}
        value={Math.min(to, Math.max(from, cursor))}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay position"
        aria-valuetext={`${clock(cursor)}, ${ago} minutes before the live feed paused`}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
      />
      <p className="shrink-0 font-mono text-xs tabular-nums text-muted">
        {clock(cursor)}
        <span className="ml-2 text-dim">{atEnd ? "Latest" : `${ago} min earlier`}</span>
      </p>
    </section>
  );
}

/**
 * An account's on-time share as a bullet bar from 85 to 100%, with the contract as the target line.
 * HTML, because six charts this small would be mostly trial watermark.
 */
export function SlaBullet({ value, sla, mode, label }: { value: number; sla: number; mode: ChartMode; label: string }) {
  const at = (v: number) => Math.max(0, Math.min(100, ((v - 85) / 15) * 100));
  const ink = C.ink[mode];
  return (
    <div role="img" aria-label={label} className="relative h-5 overflow-hidden rounded-sm">
      <span className="absolute inset-y-0 left-0" style={{ width: `${at(90)}%`, background: `${toneHex("bad", mode)}4d` }} />
      <span className="absolute inset-y-0" style={{ left: `${at(90)}%`, width: `${at(sla) - at(90)}%`, background: `${toneHex("warn", mode)}4d` }} />
      <span className="absolute inset-y-0 right-0" style={{ left: `${at(sla)}%`, background: `${toneHex("ok", mode)}3d` }} />
      <span className="absolute inset-y-[6px] left-0 rounded-r-sm" style={{ width: `${at(value)}%`, background: ink }} />
      <span className="absolute inset-y-[2px] w-0.5 -translate-x-1/2 rounded-full" style={{ left: `${at(sla)}%`, background: ink }} />
    </div>
  );
}

/** Charger bays in use as an upright bar. HTML, because a gauge this small would be mostly watermark. */
export function BaysBar({ used, total, color }: { used: number; total: number; color: string }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (used / total) * 100)) : 0;
  return (
    <div className="flex h-[170px] gap-1.5" aria-hidden="true">
      <div className="relative w-7 overflow-hidden rounded-md border border-line bg-surface2">
        {/* No transition: the value moves every tick, and an animated height would lay out the page each frame. */}
        <div className="absolute inset-x-0 bottom-0" style={{ height: `${pct}%`, background: color }} />
      </div>
      <div className="flex flex-col justify-between py-0.5 font-mono text-[10px] text-dim">
        <span>{total}</span>
        <span>{total / 2}</span>
        <span>0</span>
      </div>
    </div>
  );
}
