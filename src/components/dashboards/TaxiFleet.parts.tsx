import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, fmtInt, StatusBadge, StatusIcon, statusText, toneHex, type Status } from "@/components/dashboards/kit";
import { C, CAR_KEYS, safetyStatus, SAFETY_BANDS, ZONE_STEPS, zoneColor } from "@/components/dashboards/TaxiFleet.charts";
import { clock, MIN, type NearCar, type Shift, type Waiting } from "@/components/dashboards/TaxiFleet.sim";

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

/** What the map marks mean, on one line: the two zone states that need action, then the simulated car marks. */
export function MapLegend({ mode, showCars }: { mode: ChartMode; showCars: boolean }) {
  const flagged = ZONE_STEPS.filter((s) => s.status !== "normal");
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted @[36rem]:flex-col @[36rem]:items-start" aria-label="Map key">
      {flagged.map((s) => (
        <li key={s.label} className={cn("inline-flex items-center gap-1.5", statusText(s.status))}>
          <Mark color={zoneColor(s.upTo === Infinity ? 99 : s.upTo - 0.01, mode)} shape="hex" />
          <StatusIcon status={s.status} className="size-3.5" />
          {s.status === "watch" ? `Watch, ${s.label} per free car` : `Critical, ${s.label.toLowerCase()}`}
        </li>
      ))}
      {showCars &&
        CAR_KEYS.map((k, i) => (
          <Key key={k} color={C[k][mode]} label={CAR_SHORT[i]} shape={i === 0 ? "circle" : i === 1 ? "triangle" : i === 2 ? "diamond" : "ring"} />
        ))}
    </ul>
  );
}

/** Car states as the map key names them. */
const CAR_SHORT = ["Free", "To pickup", "On trip", "On break"];

const fmtWait = (seconds: number) => {
  const s = Math.round(seconds);
  return s < 60 ? `${s} s` : `${Math.floor(s / MIN)} min ${String(s % MIN).padStart(2, "0")} s`;
};

/** The selected zone: its real trips, open requests, nearest free cars and the repositioning tool. */
export function ZoneCard({
  picker,
  ratio,
  status,
  queue,
  near,
  moveN,
  onMoveN,
  etaNow,
  etaAfter,
  onSend,
  sendable,
  moved,
  real,
}: {
  /** The zone select, which doubles as the card's heading. */
  picker: ReactNode;
  ratio: number;
  status: Status;
  queue: { total: number; items: Waiting[] };
  near: NearCar[];
  moveN: number;
  onMoveN: (n: number) => void;
  etaNow: number;
  etaAfter: number;
  onSend: () => void;
  sendable: boolean;
  moved: string | null;
  /** Recorded trips from this zone: pickups so far and the day's average fare. */
  real: { pickups: number; fare: number };
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:col-span-3">
        {picker}
        <dl className="flex gap-6">
          <RealStat label="Real pickups so far" value={fmtInt(real.pickups)} />
          <RealStat label="Average fare" value={`$${real.fare.toFixed(2)}`} />
        </dl>
        {status !== "normal" && <StatusBadge status={status} label={`${STATUS_WORD[status]}, ${ratio >= 9.95 ? "over 10" : ratio.toFixed(1)} riders per free car`} />}
      </div>

      <section aria-labelledby={`${id}-q`}>
        <h4 id={`${id}-q`} className="flex items-baseline justify-between gap-2 text-[13px] text-muted">
          Open requests <span className="text-sm tabular-nums text-ink">{fmtInt(queue.total)}</span>
        </h4>
        {queue.items.length === 0 ? (
          <p className="mt-1.5 text-sm text-muted">Every request has a car</p>
        ) : (
          <ol className="mt-1 divide-y divide-line text-sm">
            {queue.items.slice(0, 3).map((r) => {
              const late = r.waited > 5 * MIN;
              return (
                <li key={r.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="min-w-0 truncate text-muted">To {r.dest}</span>
                  <span className={cn("inline-flex shrink-0 items-center gap-1 tabular-nums", late ? statusText("watch") : "text-ink")}>
                    {late && <StatusIcon status="watch" className="size-3.5" />}
                    {fmtWait(r.waited)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby={`${id}-n`}>
        <h4 id={`${id}-n`} className="text-[13px] text-muted">
          Nearest free cars
        </h4>
        {near.length === 0 ? (
          <p className="mt-1.5 text-sm text-muted">No free car nearby</p>
        ) : (
          <ol className="mt-1 divide-y divide-line text-sm">
            {near.slice(0, 3).map((c) => (
              <li key={c.car} className="flex items-center justify-between gap-2 py-1.5">
                <span className="min-w-0 truncate text-ink">{c.name}</span>
                <span className="shrink-0 tabular-nums text-ink">{c.eta.toFixed(0)} min</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby={`${id}-r`} className="rounded-xl border border-line p-3">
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
          <output htmlFor={`${id}-n-input`} className="w-16 shrink-0 text-right text-sm tabular-nums text-ink">
            {moveN} cars
          </output>
        </div>
        <p className="mt-2 text-sm text-muted">
          Pickup ETA <span className="tabular-nums text-ink">{etaNow.toFixed(0)} min</span> →{" "}
          <span className={cn("tabular-nums", etaAfter < etaNow - 0.5 ? statusText("normal") : "text-ink")}>{etaAfter.toFixed(0)} min</span>
        </p>
        <button
          type="button"
          onClick={onSend}
          disabled={!sendable}
          title={sendable ? `Move ${moveN} free cars into this zone` : "Switch to Live to send cars"}
          className={cn(CONTROL, "mt-2 w-full justify-center")}
        >
          Send {moveN} cars
        </button>
        {moved && <p className="mt-2 text-[13px] text-muted">{moved}</p>}
      </section>
    </div>
  );
}

const STATUS_WORD: Record<Status, string> = { normal: "Normal", watch: "Watch", critical: "Critical", offline: "Offline" };

function RealStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-base tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** A driver's shift so far. */
export function ShiftCard({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const st = safetyStatus(shift.safetyScore);
  const rows: [string, ReactNode][] = [
    ["Trips today", fmtInt(shift.trips)],
    ["Earnings", `$${fmtInt(shift.earnings)}`],
    ["Rating today", shift.rating.toFixed(2)],
    ["Acceptance", `${shift.accept.toFixed(0)}%`],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink">{shift.name}</p>
          <p className="text-[13px] text-muted">
            {shift.state} in {shift.zone}
          </p>
        </div>
        <button type="button" onClick={onClose} className={cn(CONTROL, "shrink-0")} title="Close the shift card">
          Close
        </button>
      </div>
      <StatusBadge status={st} label={`Safety score ${shift.safetyScore}`} className="self-start" />
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="truncate text-[13px] text-muted">{k}</dt>
            <dd className="text-base tabular-nums text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The bubble colours that need attention, and what a bubble's size means. */
export function SafetyKey({ mode }: { mode: ChartMode }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Bubble key">
      {SAFETY_BANDS.map((b) => (
        <li key={b.label} className={cn("inline-flex items-center gap-1.5", statusText(b.status))}>
          <Mark color={b.status === "watch" ? (mode === "dark" ? "#f5a623" : "#e08e0b") : mode === "dark" ? "#ff5d6c" : "#e5384c"} shape="circle" />
          <StatusIcon status={b.status} className="size-3.5" />
          {b.label}
        </li>
      ))}
      <li>Size is trips today</li>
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
      <p className="shrink-0 text-[13px] tabular-nums text-muted">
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
