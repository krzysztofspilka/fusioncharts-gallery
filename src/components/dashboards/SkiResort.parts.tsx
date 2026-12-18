"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { Segmented, StatusBadge, StatusIcon, statusText, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { CARRIERS, compass, LIFTS, SECTORS } from "@/components/dashboards/SkiResort.data";
import {
  clock,
  EVAC_DECISION,
  inspectLimit,
  liftStatus,
  REDUCED,
  sensorReadings,
  span,
  STATE_WORD,
  windStatus,
  type Frame,
  type LiftView,
  type Stage,
} from "@/components/dashboards/SkiResort.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

// ---------------------------------------------------------------- small pieces

export function Key({ color, label, line, dashed, arrow }: { color: string; label: string; line?: boolean; dashed?: boolean; arrow?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {arrow ? (
        <svg width="18" height="8" viewBox="0 0 18 8" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="4" x2="12" y2="4" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11 1 16.5 4 11 7Z" fill={color} />
        </svg>
      ) : line ? (
        <svg width="18" height="6" viewBox="0 0 18 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="17" y2="3" stroke={color} strokeWidth="2.4" strokeDasharray={dashed ? "3.5 2.5" : undefined} strokeLinecap="round" />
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
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

export function Reading({ label, value, unit, status, note }: { label: string; value: string; unit?: string; status?: Status; note?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className="min-w-0">
      <dt className={cn(LABEL, "truncate")}>{label}</dt>
      <dd className={cn("mt-0.5 flex items-center gap-1.5 text-lg font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {flagged && <StatusIcon status={status} />}
        <span className="truncate">
          {value}
          {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
        </span>
      </dd>
      {note && <dd className="mt-0.5 truncate text-xs text-dim">{note}</dd>}
    </div>
  );
}

export function StatusLine({ status, title, detail, children }: { status: Status; title: string; detail: string; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <StatusIcon status={status} className="mt-1 size-5" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight text-ink">
          <span aria-live="polite">{title}</span>
          {status !== "normal" && <StatusBadge status={status} label={status === "offline" ? "Closed" : undefined} />}
        </p>
        <p className="mt-0.5 text-sm text-muted">{detail}</p>
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- replay

export function ReplayBar({ frames, cursor, playing, onCursor, onToggle }: { frames: Frame[]; cursor: number; playing: boolean; onCursor: (i: number) => void; onToggle: () => void }) {
  const fr = frames[cursor];
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface2/60 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={playing}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition hover:border-line-strong"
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
        <span className="font-mono text-[11px] tabular-nums text-dim">{clock(frames[0].t)}</span>
        <input
          type="range"
          min={0}
          max={frames.length - 1}
          value={cursor}
          onChange={(e) => onCursor(Number(e.target.value))}
          className="min-w-0 flex-1 accent-[var(--color-brand,#6d4bff)]"
          aria-valuetext={clock(fr.t)}
        />
        <span className="font-mono text-[11px] tabular-nums text-dim">{clock(frames[frames.length - 1].t)}</span>
      </label>
      <p className="text-xs text-dim">Live is paused while you replay</p>
    </div>
  );
}

// ---------------------------------------------------------------- piste map background

type Pt = [number, number];
const sv = ([x, y]: Pt) => `${x},${100 - y}`;
const poly = (pts: Pt[]) => pts.map(sv).join(" ");

/** A smooth line through the points: each corner becomes a curve through the midpoints. */
function smoothPath(pts: Pt[]): string {
  if (pts.length < 3) return `M${pts.map(sv).join(" L")}`;
  let d = `M${sv(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mid: Pt = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    d += ` Q${sv(pts[i])} ${sv(mid)}`;
  }
  return `${d} L${sv(pts[pts.length - 1])}`;
}

const FOREST: Pt[][] = [
  [[0, 0], [42, 0], [40, 8], [37, 15], [33, 13], [30, 21], [26, 19], [22, 27], [17, 24], [13, 32], [8, 29], [4, 36], [0, 33]],
  [[60, 0], [100, 0], [100, 34], [97, 30], [93, 37], [89, 31], [85, 36], [80, 29], [75, 33], [71, 25], [66, 27], [63, 18], [60, 12]],
];
const RIDGE: Pt[] = [[0, 91], [6, 94], [13, 92], [20, 96], [27, 93], [34, 95.5], [41, 93.5], [48, 96], [55, 99.5], [61, 96.5], [67, 98.5], [74, 96], [80, 100], [0, 100]];
const GLACIER: Pt[] = [[75, 82], [82, 78], [89, 80], [95, 77], [100, 79], [100, 100], [82, 100], [77, 93], [74, 87]];
const PISTES: Pt[][] = [
  [[55, 91], [49, 82], [45, 69], [47, 56]],
  [[55, 91], [60, 84], [62, 72], [59, 59], [56, 52]],
  [[65, 82], [70, 73], [68, 62], [62, 52]],
  [[50, 47], [45, 38], [46, 26], [49, 12]],
  [[52, 48], [57, 38], [55, 24], [52, 10]],
  [[19, 52], [13, 42], [12, 30], [16, 14]],
  [[19, 52], [25, 43], [28, 32], [22, 16]],
  [[27, 84], [21, 74], [20, 62]],
  [[15, 82], [9, 72], [12, 62]],
  [[80, 54], [75, 44], [77, 30], [82, 12]],
  [[80, 54], [86, 46], [89, 32], [88, 20]],
  [[87, 88], [84, 78], [80, 66], [80, 58]],
  [[82, 91], [77, 84], [74, 76]],
  [[96, 96], [93, 90], [90, 87]],
  [[68, 71], [73, 62], [74, 54]],
  [[38, 79], [34, 70], [34, 62]],
  [[44, 75], [39, 66], [42, 55]],
  [[72, 94], [69, 88], [66, 84]],
];
const CONTOURS = [22, 40, 58, 74].map((y, k) =>
  Array.from({ length: 41 }, (_, j) => {
    const x = j * 2.5;
    return [x, y + 2.4 * Math.sin(x / 9 + k * 1.3) + 1.1 * Math.sin(x / 4 + k)] as Pt;
  }),
);
const VILLAGE: Pt[] = [[46.5, 3.5], [48.2, 6], [52.4, 4.2], [53.8, 6.8], [47.6, 2], [54.6, 2.6]];

const MAP_COLORS: Record<ChartMode, Record<"bg" | "forest" | "rock" | "glacier" | "piste" | "contour" | "house", string>> = {
  dark: { bg: "#151923", forest: "#122019", rock: "#1f2433", glacier: "#171f33", piste: "#20263a", contour: "#1b2030", house: "#2a3043" },
  light: { bg: "#edf1f7", forest: "#dce9e0", rock: "#dadfe8", glacier: "#e1ebf9", piste: "#fafbfd", contour: "#e1e6ee", house: "#c3cad7" },
};

/** Sector names on the map, in axis units. */
const SECTOR_AT: Pt[] = [
  [64, 4],
  [27, 17],
  [7, 92],
  [43, 97],
  [87, 26],
  [87.5, 64],
];

/** The drawn mountain behind the lift lines. It shares the chart's axis units, so stations sit on their runs. */
export function PisteBackdrop({ mode, fr, narrow }: { mode: ChartMode; fr: Frame; narrow: boolean }) {
  const c = MAP_COLORS[mode];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <rect width="100" height="100" fill={c.bg} />
        {CONTOURS.map((pts, k) => (
          <path key={k} d={smoothPath(pts)} fill="none" stroke={c.contour} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        {FOREST.map((pts, k) => (
          <polygon key={k} points={poly(pts)} fill={c.forest} />
        ))}
        <polygon points={poly(GLACIER)} fill={c.glacier} />
        <polygon points={poly(RIDGE)} fill={c.rock} />
        {PISTES.map((pts, k) => (
          <path key={k} d={smoothPath(pts)} fill="none" stroke={c.piste} strokeWidth={narrow ? 3 : 4.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        ))}
        {VILLAGE.map(([x, y], k) => (
          <rect key={k} x={x - 0.55} y={100 - y - 0.8} width="1.1" height="1.6" rx="0.2" fill={c.house} />
        ))}
      </svg>
      {SECTORS.map((name, k) => (
        <span
          key={name}
          className={cn(
            "absolute -translate-y-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-dim sm:text-[11px]",
            SECTOR_AT[k][0] < 15 ? "translate-x-0" : "-translate-x-1/2",
          )}
          style={{ left: `${SECTOR_AT[k][0] < 15 ? 2 : SECTOR_AT[k][0]}%`, top: `${100 - SECTOR_AT[k][1]}%` }}
        >
          {name}
        </span>
      ))}
      <div className="absolute left-2.5 top-2.5 hidden items-center gap-2 rounded-lg bg-surface/85 px-2 py-1 text-[11px] text-muted shadow-sm backdrop-blur-sm sm:flex">
        <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeOpacity="0.4" />
          <g transform={`rotate(${(fr.dir + 180) % 360} 10 10)`}>
            <path d="M10 3.5 13 10.5H11V16H9V10.5H7Z" fill="currentColor" />
          </g>
        </svg>
        <span className="tabular-nums">
          Summit wind {fr.U.toFixed(0)} m/s from {compass(fr.dir)}
        </span>
      </div>
      <span className="absolute bottom-2 right-3 hidden font-mono text-[10px] uppercase tracking-[0.16em] text-dim sm:block">North up</span>
    </div>
  );
}

// ---------------------------------------------------------------- lift card

const STAGES: { value: Stage; label: string }[] = [
  { value: "full", label: "Full speed" },
  { value: "reduced", label: "Reduced" },
  { value: "hold", label: "Hold" },
];

/** The rope from bottom to top station with its towers, anemometers and the carriers on it. */
function LineProfile({ i, v, mode }: { i: number; v: LiftView; mode: ChartMode }) {
  const l = LIFTS[i];
  const W = 320;
  const H = 74;
  const y = (x: number) => 62 - (x / W) * 50 + Math.sin((x / W) * Math.PI) * 6;
  const towerX = (k: number) => 14 + ((W - 28) * k) / (l.towers + 1);
  const status = liftStatus(v);
  const rope = status === "normal" ? (mode === "dark" ? "#9098aa" : "#5a6175") : status === "offline" ? (mode === "dark" ? "#4a5163" : "#b8bfcc") : undefined;
  const sensors = sensorReadings(i, v, 0).map((s) => {
    const n = s.name.startsWith("Tower") ? Number(s.name.slice(6)) : s.name.startsWith("Top") ? l.towers + 1 : 0;
    return { x: towerX(n), critical: s.critical };
  });
  const dots = Math.min(28, Math.round(v.onLine / 2));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("h-[74px] w-full", status !== "normal" && status !== "offline" && statusText(status))} role="img" aria-label={`Line profile of ${l.id}: ${l.towers} towers, ${sensors.length} anemometers, ${v.onLine} carriers on the line`}>
      <path d={`M14 ${y(14)} ${Array.from({ length: 33 }, (_, k) => `L${14 + ((W - 28) * k) / 32} ${y(14 + ((W - 28) * k) / 32)}`).join(" ")}`} fill="none" stroke={rope ?? "currentColor"} strokeWidth="1.6" strokeDasharray={v.state === "closed" || v.state === "stopped" ? "4 3" : undefined} />
      {Array.from({ length: l.towers }, (_, k) => {
        const x = towerX(k + 1);
        return <line key={k} x1={x} x2={x} y1={y(x) + 1} y2={y(x) + 10} className="stroke-line-strong" strokeWidth="1.4" />;
      })}
      <rect x="4" y={y(14) - 4} width="12" height="10" rx="1.5" className="fill-surface2 stroke-line-strong" />
      <rect x={W - 16} y={y(W - 14) - 6} width="12" height="10" rx="1.5" className="fill-surface2 stroke-line-strong" />
      {Array.from({ length: dots }, (_, k) => {
        const x = 20 + ((W - 40) * (k + 0.5)) / dots;
        return <circle key={k} cx={x} cy={y(x) + 3.2} r="1.5" className="fill-muted" />;
      })}
      {sensors.map((s, k) => (
        <g key={k}>
          <line x1={s.x} x2={s.x} y1={y(s.x) - 2} y2={y(s.x) - 9} className={s.critical ? "stroke-brand" : "stroke-dim"} strokeWidth="1" />
          <circle cx={s.x} cy={y(s.x) - 10.5} r={s.critical ? 2.6 : 1.9} className={s.critical ? "fill-brand" : "fill-dim"} />
        </g>
      ))}
      <text x="4" y={H - 1} className="fill-dim font-mono text-[9px]">
        {fmt(l.altBottom)} m
      </text>
      <text x={W - 4} y="9" textAnchor="end" className="fill-dim font-mono text-[9px]">
        {fmt(l.altTop)} m
      </text>
    </svg>
  );
}

export function LiftCard({
  i,
  v,
  t,
  mode,
  disabled,
  onStage,
}: {
  i: number;
  v: LiftView;
  t: number;
  mode: ChartMode;
  disabled: boolean;
  onStage: (stage: Stage) => void;
}) {
  const l = LIFTS[i];
  const status = liftStatus(v);
  const wind = windStatus(v.cross);
  const held = v.state === "hold" || v.state === "stopped";
  const since = held && v.stopAt !== null ? t - v.stopAt : 0;
  const evacShare = Math.min(1, since / EVAC_DECISION);
  const forced = v.wl > (v.manual === "hold" ? 2 : v.manual === "reduced" ? 1 : 0);
  const sensors = sensorReadings(i, v, t);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-ink">
            {l.id} {l.name}
          </p>
          <p className="text-xs text-muted">
            {l.kind}, {SECTORS[l.sector]} sector
          </p>
        </div>
        <StatusBadge status={status} label={STATE_WORD[v.state]} />
      </div>

      {held && (
        <div className={cn("rounded-lg border px-3 py-2", "border-[#e5384c]/40 bg-[#e5384c]/8 [[data-theme=dark]_&]:border-[#ff5d6c]/40 [[data-theme=dark]_&]:bg-[#ff5d6c]/10")}>
          <p className={cn("flex items-center gap-1.5 text-sm font-medium", statusText("critical"))}>
            <StatusIcon status="critical" />
            {v.state === "stopped" ? "Emergency stop" : "Wind hold"} for {span(since)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {v.onLine} carriers on the line, about {fmt(v.riders)} riders
          </p>
          <div className="mt-2">
            <div className="flex items-center justify-between text-[11px] text-dim">
              <span>Evacuation readiness</span>
              <span className="tabular-nums">
                {span(Math.max(0, EVAC_DECISION - since))} to decision
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-label="Time on hold against the evacuation decision point" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(evacShare * 100)}>
              <div className="h-full rounded-full bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]" style={{ width: `${evacShare * 100}%` }} />
            </div>
          </div>
        </div>
      )}

      <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5">
        <Reading label="Crosswind" value={v.state === "closed" ? "–" : v.cross.toFixed(1)} unit="m/s" status={v.state === "closed" ? undefined : wind} note={`Tower ${l.critical}`} />
        <Reading label="Rope speed" value={v.speed.toFixed(1)} unit="m/s" note={`Design ${l.speed.toFixed(1)}`} />
        <Reading label="Drive" value={fmt(v.power)} unit="kW" />
        <Reading label="Skiers/h" value={fmt(v.thr)} note={`Of ${fmt(l.cap)}`} />
        <Reading label="Queue" value={v.wait === null ? "–" : v.wait.toFixed(0)} unit={v.wait === null ? undefined : "min"} status={v.qAlarm ? "watch" : undefined} note={v.wait === null ? "Not boarding" : `${fmt(v.queue)} waiting`} />
        <Reading label="On line" value={String(v.onLine)} note={`Of ${CARRIERS[i]} carriers`} />
        <Reading label="Rides today" value={fmt(v.rides)} />
        <Reading label="Stops today" value={String(v.stops)} status={v.stops > 2 ? "watch" : undefined} />
        <Reading label="Inspection" value={fmt(Math.max(0, inspectLimit(i) - v.hours))} unit="h left" status={v.hours >= inspectLimit(i) ? "critical" : v.hours >= inspectLimit(i) * 0.9 ? "watch" : undefined} />
      </dl>

      <div className="rounded-lg bg-surface2/60 px-2 pt-1.5">
        <LineProfile i={i} v={v} mode={mode} />
      </div>

      <div>
        <p className={LABEL}>
          Wind sensors, {sensors.length} on this lift
        </p>
        <ul className="mt-1 grid grid-cols-2 gap-x-4 text-xs">
          {sensors.map((s) => (
            <li key={s.name} className="flex items-center justify-between gap-2 border-b border-line py-1 last:border-0">
              <span className={cn("truncate", s.critical ? "font-medium text-ink" : "text-muted")}>
                {s.name}
                {s.critical && <span className="ml-1 text-dim">critical</span>}
              </span>
              <span className="font-mono tabular-nums text-ink">{v.state === "closed" ? "–" : s.speed.toFixed(1)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={LABEL}>Speed stage</p>
          <p className="text-[11px] text-dim">Simulated</p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {disabled ? (
            <p className="text-xs text-muted">Return to Live to change the speed stage</p>
          ) : (
            <Segmented label={`Speed stage for ${l.id}`} options={STAGES} value={v.manual} onChange={onStage} />
          )}
        </div>
        <p className="mt-1.5 text-xs text-dim">
          {v.state === "closed"
            ? v.why ?? "Closed"
            : forced
              ? `Wind policy holds it at ${v.wl === 2 ? "a hold" : "reduced speed"} until the crosswind eases`
              : `Reduced runs at ${Math.round(REDUCED * 100)}% of design speed. Wind policy can still slow it`}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- bullet rows

/**
 * A bullet bar in HTML: shaded bands, the value as a dark bar and an optional target line.
 * Small lists of these would be mostly trial watermark as charts.
 */
export function HBullet({ value, max, bands, target, targetColor, label }: { value: number; max: number; bands: { from: number; to: number; color: string }[]; target?: number; targetColor?: string; label: string }) {
  const at = (x: number) => Math.max(0, Math.min(100, (x / max) * 100));
  return (
    <div role="img" aria-label={label} className="relative h-5 overflow-hidden rounded-sm bg-[#e3e7ef] [[data-theme=dark]_&]:bg-[#262b38]">
      {bands.map((b) => (
        <span key={`${b.from}-${b.to}`} className="absolute inset-y-0" style={{ left: `${at(b.from)}%`, width: `${Math.max(0, at(b.to) - at(b.from))}%`, background: b.color }} />
      ))}
      <span className="absolute inset-y-[6px] left-0 rounded-r-sm bg-ink" style={{ width: `${at(value)}%` }} />
      {target !== undefined && <span className="absolute inset-y-[2px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: `${at(target)}%`, background: targetColor }} />}
    </div>
  );
}

/** An upright bar between two limits, with tick labels and an optional dashed mark. */
export function VBar({ value, min, max, color, ticks, unit, mark, markColor, label }: { value: number; min: number; max: number; color: string; ticks: number[]; unit: string; mark?: number; markColor?: string; label: string }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;
  return (
    <div role="img" aria-label={label} className="mx-auto flex h-[150px] w-fit gap-1.5">
      <div className="relative w-6 overflow-hidden rounded-md border border-line bg-surface2">
        <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: at(value), background: color }} />
        {mark !== undefined && <div className="absolute inset-x-0 border-t-2 border-dashed" style={{ bottom: at(mark), borderColor: markColor }} />}
      </div>
      <div className="relative w-12 font-mono text-[10px] text-dim" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="absolute left-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: at(t) }}>
            {t} {unit}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Avalanche danger as five steps, lit up to the current level. */
export function DangerSteps({ level, colors }: { level: number; colors: string[] }) {
  return (
    <div className="mt-1.5" role="img" aria-label={`Avalanche danger level ${level} of 5`}>
      <div className="grid grid-cols-5 gap-1">
        {colors.map((c, k) => (
          <span key={c} className={cn("h-3 rounded-sm", k >= level && "opacity-20")} style={{ background: c }} />
        ))}
      </div>
      <div className="mt-0.5 grid grid-cols-5 gap-1 text-center font-mono text-[10px] text-dim" aria-hidden="true">
        {colors.map((c, k) => (
          <span key={c}>{k + 1}</span>
        ))}
      </div>
    </div>
  );
}

export function BulletRow({ title, meta, status, selected, onPick, children }: { title: string; meta: string; status?: Status; selected?: boolean; onPick?: () => void; children: ReactNode }) {
  const flagged = status && status !== "normal";
  const head = (
    <>
      <span className="block truncate text-xs font-medium text-ink">{title}</span>
      <span className={cn("flex items-center gap-1 font-mono text-[11px] tabular-nums", flagged ? statusText(status) : "text-dim")}>
        {flagged && <StatusIcon status={status} className="size-3" />}
        <span className="truncate">{meta}</span>
      </span>
    </>
  );
  return (
    <li className={cn("grid grid-cols-1 items-center gap-x-3 rounded-lg border px-2 py-0.5 sm:grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)]", selected ? "border-brand/60 bg-brand/5" : "border-transparent")}>
      {onPick ? (
        <button type="button" onClick={onPick} aria-pressed={selected} className="min-w-0 text-left">
          {head}
        </button>
      ) : (
        <div className="min-w-0">{head}</div>
      )}
      {children}
    </li>
  );
}

// ---------------------------------------------------------------- gantt

const GANTT_PACKS: Pack[] = ["gantt"];

/**
 * A Gantt chart drawn at a measured pixel width and redrawn from scratch whenever `version` changes.
 * FusionCharts Gantt charts never finish a setJSONData, and a percentage width leaks a resize listener.
 */
export const GanttChart = memo(
  function GanttChart({ label, height, version, build }: { label: string; height: number; version: string; build: (width: number) => object }) {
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
        {width > 0 ? <MountedGantt key={`${version}-${width}`} width={width} height={height} build={build} /> : <div className="h-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
      </div>
    );
  },
  (a, b) => a.version === b.version && a.height === b.height && a.label === b.label,
);

function MountedGantt({ width, height, build }: { width: number; height: number; build: (width: number) => object }) {
  const [dataSource] = useState(() => build(width));
  return <FusionRender packs={GANTT_PACKS} type="gantt" width={String(width)} height={String(height)} dataFormat="json" dataSource={dataSource} />;
}
