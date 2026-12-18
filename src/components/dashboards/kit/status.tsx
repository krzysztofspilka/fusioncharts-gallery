"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { useTick } from "./hooks";
import { CONTROL, Segmented, TONE_SOFT, TONE_TEXT, toneHex, type Tone } from "./ui";

/** The four states every dashboard uses. Never shown by colour alone: each carries an icon and a word. */
export type Status = "normal" | "watch" | "critical" | "offline";

export const STATUS_LABEL: Record<Status, string> = { normal: "Normal", watch: "Watch", critical: "Critical", offline: "Offline" };

const STATUS_TONE: Record<Status, Tone | null> = { normal: "ok", watch: "warn", critical: "bad", offline: null };

const STATUS_BORDER: Record<Status, string> = {
  normal: "border-[#1fae6a] [[data-theme=dark]_&]:border-[#3dd68c]",
  watch: "border-[#e08e0b] [[data-theme=dark]_&]:border-[#f5a623]",
  critical: "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]",
  offline: "border-line-strong",
};

/** Status colour as hex, for chart data. */
export function statusHex(status: Status, mode: ChartMode): string {
  const tone = STATUS_TONE[status];
  return tone ? toneHex(tone, mode) : mode === "dark" ? "#6b7385" : "#8b93a7";
}

/** Text colour class for a status. */
export function statusText(status: Status): string {
  const tone = STATUS_TONE[status];
  return tone ? TONE_TEXT[tone] : "text-dim";
}

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const common = { viewBox: "0 0 16 16", className: cn("size-3.5 shrink-0", statusText(status), className), "aria-hidden": true } as const;
  switch (status) {
    case "normal":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="8" r="6.2" />
          <path d="m5.4 8.2 1.8 1.8 3.5-3.7" />
        </svg>
      );
    case "watch":
      return (
        <svg {...common} fill="currentColor">
          <path d="M7.1 2.1a1 1 0 0 1 1.8 0l5.6 10.4a1 1 0 0 1-.9 1.5H2.4a1 1 0 0 1-.9-1.5Z" />
          <path d="M8 6v3.4M8 11.3v.1" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "critical":
      return (
        <svg {...common} fill="currentColor">
          <path d="M5.3 1.5h5.4l3.8 3.8v5.4l-3.8 3.8H5.3l-3.8-3.8V5.3Z" />
          <path d="M8 4.6v4M8 11.2v.1" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "offline":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="8" cy="8" r="6.2" strokeDasharray="2.4 2.2" />
          <path d="M5.5 10.5 10.5 5.5" />
        </svg>
      );
  }
}

/** Icon plus word, optionally with your own label after the status word. */
export function StatusBadge({ status, label, className }: { status: Status; label?: string; className?: string }) {
  const tone = STATUS_TONE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium",
        tone ? cn(TONE_SOFT[tone], TONE_TEXT[tone]) : "bg-surface2 text-dim",
        className,
      )}
    >
      <StatusIcon status={status} className="size-3" />
      {label ?? STATUS_LABEL[status]}
    </span>
  );
}

/** A tiny line for KPI tiles. Plain SVG: a chart instance this small costs more than it shows. */
export function Sparkline({ values, className, status }: { values: number[]; className?: string; status?: Status }) {
  if (values.length < 2) return <div className={cn("h-7", className)} aria-hidden="true" />;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  const step = 100 / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(2)},${(26 - ((v - min) / span) * 24).toFixed(2)}`).join(" ");
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className={cn("h-7 w-full", status ? statusText(status) : "text-brand", className)} aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export interface Delta {
  /** Shown as written, for example "+2.1%" or "−40 s". */
  text: string;
  direction: "up" | "down" | "flat";
  /** Whether this change is good news. Decides the colour; the arrow and text carry the meaning. */
  good?: boolean;
}

/** A header tile: label, value, delta and sparkline. Put 5 to 8 of them in a `KpiGrid`. */
export function KpiTile({
  label,
  value,
  unit,
  delta,
  spark,
  status,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: Delta;
  spark?: number[];
  status?: Status;
  note?: ReactNode;
}) {
  const deltaTone: Tone | null = delta?.good === undefined || delta.direction === "flat" ? null : delta.good ? "ok" : "bad";
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-line bg-surface px-3.5 py-3">
      <dt className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="line-clamp-2 min-w-0 font-mono text-[11px] uppercase tracking-[0.08em] text-dim sm:tracking-[0.12em]">{label}</span>
        {status && status !== "normal" && <StatusBadge status={status} />}
      </dt>
      <dd className={cn("mt-1 truncate text-2xl font-light tabular-nums tracking-tight", status && status !== "normal" ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-sm text-dim">{unit}</span>}
      </dd>
      <dd className="mt-0.5 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
        {delta && (
          <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums", deltaTone ? TONE_TEXT[deltaTone] : "text-muted")}>
            <span aria-hidden="true">{delta.direction === "up" ? "▲" : delta.direction === "down" ? "▼" : "▶"}</span>
            {delta.text}
          </span>
        )}
        {note && <span className="min-w-0 truncate text-muted">{note}</span>}
      </dd>
      {spark && (
        <dd className="mt-1.5">
          <Sparkline values={spark} status={status && status !== "normal" ? status : undefined} />
        </dd>
      )}
    </div>
  );
}

/**
 * Columns per tile count. Content is at most about 1,200 px wide, so rows stay at three to five
 * tiles and wrap into even rows rather than squeezing every tile onto one line.
 */
const KPI_COLS: Record<number, string> = {
  5: "sm:grid-cols-3 xl:grid-cols-5",
  6: "sm:grid-cols-3",
  7: "sm:grid-cols-3 lg:grid-cols-4",
  8: "sm:grid-cols-2 lg:grid-cols-4",
};

/** The header KPI strip: two tiles a row on phones, then even rows of three to five. */
export function KpiGrid({ children, count, className }: { children: ReactNode; count: number; className?: string }) {
  return <dl className={cn("grid grid-cols-2 gap-3", KPI_COLS[count] ?? "sm:grid-cols-3 lg:grid-cols-4", className)}>{children}</dl>;
}

export interface Alert {
  id: string;
  status: Status;
  /** When it happened, already formatted. */
  time: string;
  title: string;
  detail?: string;
}

/** The alert rail: newest first, each with its status icon and word. */
export function AlertRail({ alerts, empty = "No active alerts", onSelect, className }: { alerts: Alert[]; empty?: string; onSelect?: (id: string) => void; className?: string }) {
  return (
    <ol className={cn("space-y-2", className)} aria-label="Alerts, newest first">
      {alerts.length === 0 && (
        <li className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">
          <StatusIcon status="normal" /> {empty}
        </li>
      )}
      {alerts.map((a) => {
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em]", statusText(a.status))}>
                <StatusIcon status={a.status} className="size-3" />
                {STATUS_LABEL[a.status]}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-dim">{a.time}</span>
            </span>
            <span className="mt-1 block text-sm font-medium text-ink">{a.title}</span>
            {a.detail && <span className="mt-0.5 block text-xs leading-5 text-muted">{a.detail}</span>}
          </>
        );
        const frame = cn("block w-full rounded-lg border-l-2 bg-surface2/60 px-3 py-2 text-left", STATUS_BORDER[a.status]);
        return (
          <li key={a.id}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(a.id)} className={cn(frame, "transition hover:bg-surface2")}>
                {body}
              </button>
            ) : (
              <div className={frame}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export type TimeRange = "live" | "1h" | "24h" | "replay";

const TIME_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "1h", label: "1 h" },
  { value: "24h", label: "24 h" },
  { value: "replay", label: "Replay" },
];

/** The global time control every dashboard carries. */
export function TimeControl({ value, onChange }: { value: TimeRange; onChange: (value: TimeRange) => void }) {
  return <Segmented label="Time range" options={TIME_OPTIONS} value={value} onChange={onChange} />;
}

/**
 * Runs a scripted scenario for `duration` seconds on the shared clock.
 * `elapsed` only advances while the dashboard is on screen, so a visitor never misses the story.
 */
export function useScenario(duration = 90, tickMs = 250) {
  const [elapsed, setElapsed] = useState<number | null>(null);
  const playing = elapsed !== null && elapsed < duration;
  useTick(() => setElapsed((e) => (e === null ? null : Math.min(duration, e + tickMs / 1000))), tickMs, playing);
  return {
    playing,
    done: elapsed !== null && elapsed >= duration,
    elapsed: elapsed ?? 0,
    progress: (elapsed ?? 0) / duration,
    play: () => setElapsed(0),
    stop: () => setElapsed(null),
  };
}

/** Play scenario button with a progress bar and time left. */
export function ScenarioButton({
  playing,
  progress,
  duration = 90,
  onPlay,
  onStop,
  label = "Play scenario",
}: {
  playing: boolean;
  progress: number;
  duration?: number;
  onPlay: () => void;
  onStop: () => void;
  label?: string;
}) {
  const left = Math.max(0, Math.ceil(duration * (1 - progress)));
  return (
    <button
      type="button"
      onClick={playing ? onStop : onPlay}
      aria-pressed={playing}
      className={cn(CONTROL, "relative overflow-hidden", playing && "border-brand/60")}
    >
      <span className="absolute inset-y-0 left-0 bg-brand/15" style={{ width: `${playing ? progress * 100 : 0}%` }} aria-hidden="true" />
      <span className="relative inline-flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
          {playing ? <rect x="4" y="4" width="8" height="8" rx="1.5" /> : <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />}
        </svg>
        {playing ? `Stop scenario, ${left} s left` : label}
      </span>
    </button>
  );
}
