"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { Badge, StatusDot, TONE_DOT, TONE_TEXT, useChartsReady, type Tone } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import { clock, DT, type Incident, type Level, type LogEntry, type ScenarioId } from "@/components/dashboards/OpsCenter.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

interface MapChartProps {
  map: string;
  label: string;
  height: number;
  build: () => object;
  /** Receives the instance once the map is drawn, like LiveChart's onReady. */
  onReady: (chart: FusionChartInstance) => void;
  version: string;
}

/**
 * LiveChart for maps. FusionCharts maps draw their first frame with NaN sizes when the
 * height is a percentage, which logs SVG errors, so this one takes a pixel height.
 */
export const MapChart = memo(
  function MapChart({ map, label, height, version, ...rest }: MapChartProps) {
    const ready = useChartsReady(MAP_PACKS, map);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap key={version} map={map} label={label} height={height} {...rest} />;
  },
  (a, b) => a.version === b.version && a.height === b.height && a.label === b.label,
);

function MountedMap({ map, label, height, build, onReady }: Omit<MapChartProps, "version">) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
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
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current(chart);
          });
        }}
      />
    </div>
  );
}

const LEVEL_TONE: Record<Level, Tone | null> = { ok: "ok", info: null, warn: "warn", critical: "bad" };
const LEVEL_WORD: Record<Level, string> = { ok: "OK", info: "Info", warn: "Warning", critical: "Critical" };

export function Key({ color, label, line, dashed }: { color: string; label: string; line?: boolean; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : (
        <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function Reading({ label, value, unit, tone, color }: { label: string; value: string; unit?: string; tone?: Tone | null; color?: string }) {
  return (
    <div className="min-w-0">
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        {label}
      </p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

export function ActionRow({
  title,
  effect,
  cost,
  status,
  statusTone,
  suggested,
  children,
}: {
  title: string;
  effect: string;
  cost: string;
  status: string;
  statusTone: Tone | null;
  suggested: boolean;
  children: ReactNode;
}) {
  return (
    <li className={cn("rounded-xl border p-3 transition-colors", suggested ? "border-brand/60 bg-brand/5" : "border-line bg-surface2/40")}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
            {title}
            {suggested && <Badge tone="info">Suggested</Badge>}
          </p>
          <p className="mt-0.5 text-xs text-muted">{effect}</p>
          <p className="mt-0.5 text-xs text-dim">
            <span className="font-medium text-muted">Trade-off.</span> {cost}
          </p>
        </div>
        <div className="flex max-w-full flex-wrap gap-1.5">{children}</div>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs">
        <StatusDot tone={statusTone ?? "info"} className={statusTone ? "" : "opacity-40"} />
        <span className={statusTone ? TONE_TEXT[statusTone] : "text-dim"}>{status}</span>
      </p>
    </li>
  );
}

export function ActionButton({
  children,
  onClick,
  pressed,
  disabled,
  label,
  primary,
}: {
  children: ReactNode;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  label?: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        primary
          ? "border-brand bg-brand text-white enabled:hover:bg-brand2"
          : pressed
            ? "border-brand/60 bg-brand/10 text-ink"
            : "border-line bg-surface text-ink enabled:hover:border-line-strong",
      )}
    >
      {children}
    </button>
  );
}

export interface Step {
  name: string;
  at: number | null;
  missing: string;
}

/** Start, page, first action, mitigation and resolution, with offsets from the start. */
export const IncidentSteps = memo(function IncidentSteps({ incident, startTime, steps, open }: { incident: Incident; startTime: number; steps: Step[]; open: boolean }) {
  return (
    <ol className="relative grid gap-0" aria-label={`Timeline of ${incident.title}`}>
      {steps.map((st, i) => {
        const done = st.at !== null;
        const offset = done ? (st.at! - incident.start) * DT : 0;
        const wall = done ? new Date(startTime + offset * 1000).toLocaleTimeString("en-GB", { hour12: false }) : "";
        const next = open && !done && steps.findIndex((x) => x.at === null) === i;
        return (
          <li key={st.name} className="relative flex items-start gap-3 pb-2.5 last:pb-0">
            {i < steps.length - 1 && <span className={cn("absolute left-[5px] top-3.5 h-full w-px", done ? "bg-line-strong" : "bg-line")} aria-hidden="true" />}
            <span
              className={cn(
                "relative mt-1 size-[11px] shrink-0 rounded-full border-2",
                done ? cn("border-transparent", TONE_DOT[i === 0 ? "warn" : i === 1 ? "bad" : i === 2 ? "info" : "ok"]) : next ? "border-brand bg-surface" : "border-line bg-surface",
              )}
              aria-hidden="true"
            />
            <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
              <span className={cn("text-sm", done ? "font-medium text-ink" : "text-muted")}>{st.name}</span>
              <span className="shrink-0 text-right font-mono text-xs tabular-nums text-dim">
                {done ? (
                  <>
                    <span className="text-ink">{i === 0 ? "0:00" : `+${clock(offset)}`}</span> {wall}
                  </>
                ) : (
                  <span className={next ? TONE_TEXT.info : undefined}>{st.missing}</span>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
});

export const LogList = memo(function LogList({ log }: { log: LogEntry[] }) {
  return (
    <div role="log" aria-label="Incident log, newest first" tabIndex={0} className="max-h-[230px] overflow-y-auto overscroll-contain rounded-md pr-1 focus-visible:outline-2 focus-visible:outline-brand">
      <ol>
        {log.map((e) => {
          const t = LEVEL_TONE[e.level];
          return (
            <li key={e.id} className="flex items-baseline gap-2.5 border-b border-line py-1.5 text-[13px] last:border-0 starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-500">
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-dim">{e.time}</span>
              <span className={cn("size-1.5 shrink-0 -translate-y-px rounded-full", t ? TONE_DOT[t] : "bg-line-strong")} aria-hidden="true" />
              <span className="sr-only">{LEVEL_WORD[e.level]}:</span>
              <span className={e.level === "critical" ? "font-medium text-ink" : "text-muted"}>{e.text}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
});

const SCENARIO_PATHS: Record<ScenarioId, ReactNode> = {
  outage: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M2.5 8h11M8 2.5c1.6 1.6 2.3 3.4 2.3 5.5S9.6 11.9 8 13.5M8 2.5C6.4 4.1 5.7 5.9 5.7 8s.7 3.9 2.3 5.5" />
      <path d="m2 2 12 12" />
    </>
  ),
  database: (
    <>
      <ellipse cx="8" cy="4" rx="5" ry="1.8" />
      <path d="M3 4v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V4M3 8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8" />
    </>
  ),
  deploy: (
    <>
      <path d="M8 1.8 13.5 5v6L8 14.2 2.5 11V5Z" />
      <path d="M2.5 5 8 8.2 13.5 5M8 8.2v6" />
    </>
  ),
  surge: <path d="M1.8 12.5 6 8.2l2.6 2.6 5.6-6.3M10.2 4.5h4v4" />,
};

export function ScenarioIcon({ id }: { id: ScenarioId }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {SCENARIO_PATHS[id]}
    </svg>
  );
}

export function ResetIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8" />
      <path d="M2.5 2.5v3h3" />
    </svg>
  );
}
