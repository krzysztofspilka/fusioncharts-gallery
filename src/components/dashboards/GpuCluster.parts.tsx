"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CONTROL, LiveChart, StatusBadge, StatusIcon, statusText, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { bandColor, JOB_SCHEMA, type Band, type JobRowOut } from "@/components/dashboards/GpuCluster.charts";
import {
  causeLabel,
  cduOf,
  clock,
  CDUS,
  DAY,
  fmtMinutes,
  inletStatus,
  MIN,
  nodeName,
  POSITIONS,
  rackName,
  RACKS,
  ROW_LETTERS,
  STATE_LABEL,
  STATE_STATUS,
  type Interruption,
  type NodeDetail,
  type RackCell,
} from "@/components/dashboards/GpuCluster.sim";
import type { ChartMode } from "@/lib/skins";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const GPU_WATCH = 72;
const GPU_CRITICAL = 83;
const gpuStatus = (v: number | null): Status => (v === null ? "offline" : v >= GPU_CRITICAL ? "critical" : v >= GPU_WATCH ? "watch" : "normal");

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

export function BandKey({ bands, mode, label }: { bands: Band[]; mode: ChartMode; label: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label={label}>
      {bands.map((b) => (
        <Key key={b.label} color={bandColor(b, mode)} label={b.label} />
      ))}
    </ul>
  );
}

export function Reading({ label, value, unit, status, color }: { label: string; value: string; unit?: string; status?: Status; color?: string }) {
  const alert = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-0.5 flex items-center gap-1.5 text-xl font-light tabular-nums leading-tight tracking-tight", alert ? statusText(status) : "text-ink")}>
        {alert && <StatusIcon status={status} />}
        <span>
          {value}
          {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
        </span>
      </p>
    </div>
  );
}

/* FusionTime ------------------------------------------------------------------------------ */

const TIME: Pack[] = ["timeseries"];

interface Built {
  version: string;
  table: unknown;
  at: number;
}

/**
 * A FusionTime chart. Its data has to become a DataTable first, which is async, so the
 * previous chart stays on screen until the next table is ready.
 */
export function TimeChart({
  version,
  rows,
  build,
  label,
  className,
  onChart,
  onReady,
  events,
}: {
  version: string;
  rows: () => { rows: JobRowOut[]; at: number };
  build: (table: unknown) => object;
  label: string;
  className: string;
  onChart: () => void;
  onReady: (chart: FusionChartInstance, at: number) => void;
  events?: FusionRenderProps["events"];
}) {
  const [built, setBuilt] = useState<Built | null>(null);
  const latest = useRef({ rows, build });
  useEffect(() => {
    latest.current = { rows, build };
  });
  useEffect(() => {
    let live = true;
    const { rows: data, at } = latest.current.rows();
    makeDataTable(data, JOB_SCHEMA).then((table) => {
      if (live) setBuilt({ version, table, at });
    });
    return () => {
      live = false;
    };
  }, [version]);
  if (!built) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <LiveChart
      packs={TIME}
      type="timeseries"
      interactive
      label={label}
      className={className}
      version={built.version}
      build={() => latest.current.build(built.table)}
      onChart={onChart}
      onReady={(chart) => onReady(chart, built.at)}
      events={events}
    />
  );
}

/* Rack detail ----------------------------------------------------------------------------- */

const GPU_CELL: Record<Status, string> = {
  normal: "border-line bg-surface2 text-ink",
  watch: "border-[#e08e0b]/60 bg-[#e08e0b]/12 [[data-theme=dark]_&]:border-[#f5a623]/60",
  critical: "border-[#e5384c]/60 bg-[#e5384c]/10 [[data-theme=dark]_&]:border-[#ff5d6c]/60",
  offline: "border-dashed border-line-strong bg-transparent text-dim",
};

function RackSelect({ value, onChange }: { value: number; onChange: (rack: number) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-xs text-muted">
      <span className="sr-only">Rack</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={cn(CONTROL, "pr-2")} aria-label="Rack">
        {Array.from({ length: RACKS / POSITIONS }, (_, row) => (
          <optgroup key={row} label={`Row ${ROW_LETTERS[row]}`}>
            {Array.from({ length: POSITIONS }, (_, p) => {
              const r = row * POSITIONS + p;
              return (
                <option key={r} value={r}>
                  Rack {rackName(r)}
                </option>
              );
            })}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function RackDetail({ rack, cell, nodes, onRack }: { rack: number; cell: RackCell; nodes: NodeDetail[]; onRack: (rack: number) => void }) {
  const status = inletStatus(cell.inlet);
  const inJob = nodes.filter((n) => n.state === "job").length;
  return (
    <div className="flex min-w-0 flex-col gap-3" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-base font-semibold text-ink">
            Rack {rackName(rack)}
            {status !== "normal" && <StatusBadge status={status} />}
          </p>
          <p className="text-xs text-muted">
            Row {ROW_LETTERS[Math.floor(rack / POSITIONS)]}, position {(rack % POSITIONS) + 1}, cooled by {CDUS[cduOf(rack)]}
          </p>
        </div>
        <RackSelect value={rack} onChange={onRack} />
      </div>
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-surface2/60 p-3">
        <Reading label="Power" value={cell.kw.toFixed(1)} unit="kW" />
        <Reading label="Inlet" value={cell.inlet.toFixed(1)} unit="°C" status={status} />
        <Reading label="In the job" value={String(inJob)} unit="of 8" />
      </div>
      <div>
        <p className={cn(LABEL, "mb-1.5")}>GPU temperature, °C</p>
        <ul className="flex flex-col gap-1.5" aria-label={`Nodes in rack ${rackName(rack)}`}>
          {nodes.map((n) => {
            const st = STATE_STATUS[n.state];
            return (
              <li key={n.node} className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] text-ink">{nodeName(n.node)}</p>
                  <p className={cn("flex items-center gap-1 truncate text-[11px]", st === "normal" ? "text-dim" : statusText(st))}>
                    {st !== "normal" && <StatusIcon status={st} className="size-3" />}
                    {STATE_LABEL[n.state]}
                  </p>
                </div>
                <ol className="grid grid-cols-8 gap-0.5" aria-label={`GPU temperatures on ${nodeName(n.node)}`}>
                  {n.gpus.map((g, i) => {
                    const gs = gpuStatus(g);
                    return (
                      <li
                        key={i}
                        title={`GPU ${i + 1}: ${g === null ? "off" : `${g.toFixed(0)} °C`}`}
                        className={cn("flex h-7 min-w-0 items-center justify-center rounded border font-mono text-[11px] tabular-nums", GPU_CELL[gs], gs === "watch" || gs === "critical" ? statusText(gs) : "")}
                      >
                        <span className="sr-only">GPU {i + 1} </span>
                        {g === null ? "Off" : g.toFixed(0)}
                        {(gs === "watch" || gs === "critical") && (
                          <>
                            <span aria-hidden="true">!</span>
                            <span className="sr-only">, {gs}</span>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* Interruptions --------------------------------------------------------------------------- */

export function InterruptionList({ items, picked, now, onPick }: { items: Interruption[]; picked: Interruption | null; now: number; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Interruptions in the last 24 hours">
        <span className={cn(LABEL, "mr-1")}>Last 24 h</span>
        {items.map((e) => {
          const open = e.end > now;
          const on = picked?.id === e.id;
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(e.id)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition",
                on ? "border-brand/60 bg-brand/10 text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              <StatusIcon status={open ? "critical" : "normal"} className="size-3" />
              <span className="font-mono tabular-nums">{clock(e.start, false)}</span>
              {causeLabel(e.cause)}
            </button>
          );
        })}
      </div>
      {picked && <InterruptionCard e={picked} now={now} />}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{children}</dd>
    </div>
  );
}

function InterruptionCard({ e, now }: { e: Interruption; now: number }) {
  const open = e.end > now;
  return (
    <div className={cn("rounded-xl border-l-2 bg-surface2/60 p-3", open ? "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]" : "border-line-strong")} aria-live="polite">
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
        <StatusBadge status={open ? "critical" : "normal"} label={open ? "Ongoing" : "Recovered"} />
        {causeLabel(e.cause)} at {clock(e.start)}
      </p>
      <p className="mt-1.5 text-sm text-muted">{e.root}</p>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Fact label="Node">{e.node !== null ? nodeName(e.node) : "No node"}</Fact>
        <Fact label="Time to recover">{open ? `${fmtMinutes(now - e.start)} so far` : fmtMinutes(e.end - e.start)}</Fact>
        <Fact label="Work redone">{fmtMinutes(Math.min(e.start, now) - e.ckpt)}</Fact>
        <Fact label="Training lost">{fmtMinutes(Math.min(e.end, now) - e.ckpt)}</Fact>
      </dl>
      <p className="mt-3 text-xs text-muted">{e.fix}</p>
    </div>
  );
}

/** Minutes each interruption took out of the last 24 h: the checkpoint rollback plus the time down. */
export function LostList({ items, now }: { items: Interruption[]; now: number }) {
  const rows = items.map((e) => ({ e, lost: Math.max(0, Math.min(e.end, now) - Math.max(e.ckpt, now - DAY)) / MIN }));
  const max = Math.max(30, ...rows.map((r) => r.lost));
  return (
    <div className="mt-4 border-t border-line pt-3">
      <p className={cn(LABEL, "mb-2")}>Where the time went</p>
      <ul className="grid grid-cols-1 gap-x-5 gap-y-1.5 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-1" aria-label="Training time lost to each interruption in the last 24 hours">
        {rows
          .slice()
          .reverse()
          .map(({ e, lost }) => (
            <li key={e.id} className="grid grid-cols-[2.6rem_minmax(0,1fr)_2.6rem] items-center gap-2 text-[11px]">
              <span className="font-mono tabular-nums text-dim">{clock(e.start, false)}</span>
              <span className="min-w-0">
                <span className="block truncate text-muted">{causeLabel(e.cause)}</span>
                <span className="mt-0.5 block h-1.5 rounded-full bg-surface2">
                  <span
                    className={cn("block h-full rounded-full", e.end > now ? "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]" : "bg-brand2")}
                    style={{ width: `${(lost / max) * 100}%` }}
                  />
                </span>
              </span>
              <span className="text-right font-mono tabular-nums text-ink">{lost.toFixed(0)} min</span>
            </li>
          ))}
      </ul>
    </div>
  );
}

/* Replay ---------------------------------------------------------------------------------- */

export function ReplayBar({
  cursor,
  from,
  to,
  playing,
  onToggle,
  onSeek,
}: {
  cursor: number;
  from: number;
  to: number;
  playing: boolean;
  onToggle: () => void;
  onSeek: (t: number) => void;
}) {
  const ago = Math.max(0, Math.round((to - cursor) / MIN));
  const atEnd = to - cursor < 15_000;
  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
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
        step={10_000}
        value={Math.min(to, Math.max(from, cursor))}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay position"
        aria-valuetext={`${clock(cursor)}, ${ago} minutes ago`}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
      />
      <p className="shrink-0 font-mono text-xs tabular-nums text-muted">
        {clock(cursor)}
        <span className="ml-2 text-dim">{atEnd ? "Caught up" : `${ago} min ago`}</span>
      </p>
    </div>
  );
}

/** A CDU's return water temperature as an upright bar from 25 to 50 °C, with the watch line dashed. HTML, because a thermometer this small would be mostly trial watermark. */
export function ReturnBar({ value, watch, color, markColor, label }: { value: number; watch: number; color: string; markColor: string; label: string }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, ((v - 25) / 25) * 100))}%`;
  return (
    <div role="img" aria-label={label} className="mt-1.5 flex h-[120px] gap-1.5">
      <div className="relative w-6 overflow-hidden rounded-md border border-line bg-surface2">
        <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: at(value), background: color }} />
        <div className="absolute inset-x-0 border-t-2 border-dashed" style={{ bottom: at(watch), borderColor: markColor }} />
      </div>
      <div className="relative w-8 font-mono text-[10px] text-dim" aria-hidden="true">
        {[50, 40, 30].map((t) => (
          <span key={t} className="absolute left-0 translate-y-1/2" style={{ bottom: at(t) }}>
            {t}°
          </span>
        ))}
      </div>
    </div>
  );
}

/** GPU-hours used against the allocation to date, on a scale of the month's allocation. HTML, because a bullet chart this thin would be mostly trial watermark. */
export function UseBar({ used, toDate, alloc, color, ink, track, label }: { used: number; toDate: number; alloc: number; color: string; ink: string; track: string; label: string }) {
  const at = (v: number) => `${alloc > 0 ? Math.max(0, Math.min(100, (v / alloc) * 100)) : 0}%`;
  return (
    <div role="img" aria-label={label} className="relative mt-1 h-4 overflow-hidden rounded-sm bg-surface2">
      <span className="absolute inset-y-0 left-0" style={{ width: at(toDate), background: track }} />
      <span className="absolute inset-y-[4px] left-0 rounded-r-sm" style={{ width: at(used), background: color }} />
      <span className="absolute inset-y-0 w-0.5 -translate-x-1/2" style={{ left: at(toDate), background: ink }} />
    </div>
  );
}
