import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusBadge, StatusIcon, statusText, TONE_TEXT, toneHex, useChartsReady, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import {
  BLOCK_LABEL,
  durationText,
  LEVEL_LABEL,
  MAP_ALIAS,
  SERVICE_LABEL,
  UNITS,
  type Bed,
  type SiteKpis,
  type UnitStat,
} from "@/components/dashboards/HospitalCapacity.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

/**
 * The incoming-patients map. FusionCharts maps draw their first frame with NaN sizes when the
 * height is a percentage, so this takes a pixel height. It is never remounted: theme and data
 * changes go through `setJSONData` on the instance passed to `onReady`.
 */
export const MapChart = memo(
  function MapChart({ label, height, build, onReady }: { label: string; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void }) {
    const ready = useChartsReady(MAP_PACKS, MAP_ALIAS);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap label={label} height={height} build={build} onReady={onReady} />;
  },
  (a, b) => a.height === b.height && a.label === b.label,
);

function MountedMap({ label, height, build, onReady }: { label: string; height: number; build: () => object; onReady: (chart: FusionChartInstance) => void }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="img" aria-label={label} style={{ height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={MAP_ALIAS}
        type={`maps/${MAP_ALIAS}`}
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

type Resizable = FusionChartInstance & { resizeTo?: (w: number, h: number) => void };

/**
 * A chart drawn at a measured pixel width. FusionCharts Gantt charts add a window resize
 * listener on every render when their width is a percentage and never remove it, so a live
 * Gantt fed with `setJSONData` leaks listeners that later fire on disposed charts.
 */
export const PixelChart = memo(
  function PixelChart(props: {
    packs: Pack[];
    type: string;
    label: string;
    height: number;
    /** Receives the measured width, so a Gantt can size its label column. */
    build: (width: number) => object;
    onChart?: (chart: FusionChartInstance) => void;
    onReady?: (chart: FusionChartInstance) => void;
    version: string;
  }) {
    const ready = useChartsReady(props.packs);
    const box = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
      const el = box.current;
      if (!el || typeof ResizeObserver === "undefined") return;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const observer = new ResizeObserver(([entry]) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setWidth(Math.floor(entry.contentRect.width)), width ? 150 : 0);
      });
      observer.observe(el);
      return () => {
        observer.disconnect();
        if (timer) clearTimeout(timer);
      };
    }, [width]);
    return (
      <div ref={box} role="img" aria-label={props.label} style={{ height: props.height }} className="w-full">
        {ready && width > 0 ? <PixelMounted key={`${props.version}-${width}`} {...props} width={width} /> : <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
      </div>
    );
  },
  (a, b) => a.version === b.version && a.height === b.height && a.label === b.label,
);

function PixelMounted({ packs, type, height, width, build, onChart, onReady }: { packs: Pack[]; type: string; height: number; width: number; build: (width: number) => object; onChart?: (c: FusionChartInstance) => void; onReady?: (c: FusionChartInstance) => void }) {
  const [dataSource] = useState(() => build(width));
  const [first] = useState(width);
  const chart = useRef<Resizable | null>(null);
  const latest = useRef({ onChart, onReady });
  useEffect(() => {
    latest.current = { onChart, onReady };
  });
  useEffect(() => {
    chart.current?.resizeTo?.(width, height);
  }, [width, height]);
  return (
    <FusionRender
      packs={packs}
      type={type}
      width={String(first)}
      height={String(height)}
      dataFormat="json"
      dataSource={dataSource}
      onRender={(c) => {
        latest.current.onChart?.(c);
        let drawn = false;
        c.addEventListener?.("renderComplete", () => {
          if (drawn) return;
          drawn = true;
          chart.current = c;
          latest.current.onReady?.(c);
        });
      }}
    />
  );
}

export function Key({ color, label, shape = "square", value }: { color: string; label: string; shape?: "square" | "line" | "dash" | "triangle" | "diamond" | "ring"; value?: string }) {
  let mark: ReactNode;
  if (shape === "line" || shape === "dash")
    mark = (
      <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
        <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={shape === "dash" ? "3 2.5" : undefined} strokeLinecap="round" />
      </svg>
    );
  else if (shape === "triangle" || shape === "diamond" || shape === "ring")
    mark = (
      <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
        {shape === "triangle" && <path d="M6 1.5 11 10.5H1Z" fill={color} />}
        {shape === "diamond" && <path d="M6 1 11 6 6 11 1 6Z" fill={color} />}
        {shape === "ring" && <circle cx="6" cy="6" r="4.2" fill={color} stroke="currentColor" strokeWidth="1.6" />}
      </svg>
    );
  else mark = <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
  return (
    <li className="inline-flex items-center gap-1.5">
      {mark}
      <span>{label}</span>
      {value !== undefined && <span className="tabular-nums text-ink">{value}</span>}
    </li>
  );
}

export function Reading({ label, value, unit, status, note }: { label: string; value: string; unit?: string; status?: Status; note?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {flagged && <StatusIcon status={status} className="size-3" />}
        {label}
      </p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
      {note && <p className="mt-0.5 truncate text-xs text-muted">{note}</p>}
    </div>
  );
}

/* Bed states */

const BED_STYLE: Record<Bed["s"], string> = {
  occ: "border-[#6d4bff]/40 bg-[#6d4bff]/12 dark:border-[#8a6cff]/45 dark:bg-[#8a6cff]/16",
  dirty: "border-[#d98a00]/55 bg-[#d98a00]/12 dark:border-[#f5a623]/55 dark:bg-[#f5a623]/14",
  clean: "border-[#1fae6a]/55 bg-[#1fae6a]/10 dark:border-[#3dd68c]/50 dark:bg-[#3dd68c]/12",
  blocked: "border-dashed border-line-strong bg-surface2/60",
};

const BED_WORD: Record<Bed["s"], string> = { occ: "Occupied", dirty: "Dirty", clean: "Clean", blocked: "Blocked" };

function BedGlyph({ state, className }: { state: Bed["s"]; className?: string }) {
  const common = { viewBox: "0 0 16 16", className: cn("size-3.5 shrink-0", className), "aria-hidden": true } as const;
  switch (state) {
    case "occ":
      return (
        <svg {...common} fill="currentColor" className={cn(common.className, "text-[#5a3ee0] dark:text-[#b9a8ff]")}>
          <circle cx="8" cy="5" r="2.6" />
          <path d="M3 13.5c.4-2.8 2.4-4.3 5-4.3s4.6 1.5 5 4.3Z" />
        </svg>
      );
    case "dirty":
      return (
        <svg {...common} fill="currentColor" className={cn(common.className, TONE_TEXT.warn)}>
          <path d="M8 1.8c2.2 3 3.8 5.2 3.8 7.4a3.8 3.8 0 0 1-7.6 0C4.2 7 5.8 4.8 8 1.8Z" />
        </svg>
      );
    case "clean":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn(common.className, TONE_TEXT.ok)}>
          <path d="m3.5 8.4 3 3 6-6.4" />
        </svg>
      );
    case "blocked":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={cn(common.className, "text-dim")}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="m4.2 11.8 7.6-7.6" />
        </svg>
      );
  }
}

const STAGE_WORD = ["", "Leaving today", "Discharge order written", "Ready to leave"];

export interface BedView {
  bed: Bed;
  label: string;
  alert: "det" | "sep" | null;
}

/** Every bed on a unit: state by icon and colour, bed number, and marks for discharges and early-warning alerts. */
export function BedGrid({ unit, stat, beds, now, status }: { unit: number; stat: UnitStat; beds: BedView[]; now: number; status: Status }) {
  const def = UNITS[unit];
  const ready = beds.filter((b) => b.bed.p?.stage === 3).length;
  const leaving = beds.filter((b) => (b.bed.p?.stage ?? 0) >= 1).length;
  const alerts = beds.filter((b) => b.alert).length;
  const counts: [Bed["s"], number][] = [
    ["occ", stat.occupied],
    ["dirty", stat.dirty],
    ["clean", stat.clean],
    ["blocked", stat.blocked],
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-ink">{def.name}</p>
          <p className="text-xs text-muted">
            {SERVICE_LABEL[def.svc]}, {LEVEL_LABEL[def.lvl].toLowerCase()}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("text-2xl font-light tabular-nums leading-none tracking-tight", status === "normal" ? "text-ink" : statusText(status))}>
            {stat.occ.toFixed(0)}
            <span className="ml-0.5 text-sm text-dim">%</span>
          </p>
          <StatusBadge status={status} className="mt-1" label={status === "critical" ? "Full" : status === "watch" ? "Nearly full" : "Has room"} />
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted" aria-label="Beds by state">
        {counts.map(([s, n]) => (
          <li key={s} className="flex items-center gap-1.5">
            <BedGlyph state={s} />
            <span className="truncate">{BED_WORD[s]}</span>
            <span className="ml-auto tabular-nums text-ink">{n}</span>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 xl:grid-cols-7" aria-label={`Beds on ${def.name}`}>
        {beds.map(({ bed, label, alert }) => {
          const stage = bed.p?.stage ?? 0;
          const parts = [`Bed ${label}`, BED_WORD[bed.s]];
          if (bed.s === "blocked" && bed.block) parts.push(BLOCK_LABEL[bed.block]);
          if (bed.s === "dirty") parts.push(bed.cleanEnd !== null ? "being cleaned" : `waiting ${durationText(now - bed.dirtyAt)} for cleaning`);
          if (bed.p && stage > 0) parts.push(STAGE_WORD[stage].toLowerCase());
          if (alert) parts.push(alert === "sep" ? "sepsis alert" : "deterioration alert");
          const text = parts.join(", ");
          return (
            <li key={label} title={text} className={cn("relative flex h-10 flex-col items-center justify-center rounded-md border", BED_STYLE[bed.s])}>
              <BedGlyph state={bed.s} />
              <span className="font-mono text-[10px] leading-none text-muted">{label.split("-")[1]}</span>
              {stage === 3 && (
                <svg viewBox="0 0 10 10" className={cn("absolute right-0.5 top-0.5 size-2.5", TONE_TEXT.ok)} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M2 5h6M5.5 2.5 8 5 5.5 7.5" />
                </svg>
              )}
              {alert && (
                <svg viewBox="0 0 10 10" className={cn("absolute left-0.5 top-0.5 size-2.5", alert === "sep" ? TONE_TEXT.bad : TONE_TEXT.warn)} aria-hidden="true" fill="currentColor">
                  <path d="M4.4 1.2a.7.7 0 0 1 1.2 0l3.8 7a.7.7 0 0 1-.6 1H1.2a.7.7 0 0 1-.6-1Z" />
                </svg>
              )}
              <span className="sr-only">{text}</span>
            </li>
          );
        })}
      </ul>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 10 10" className={cn("size-2.5", TONE_TEXT.ok)} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M2 5h6M5.5 2.5 8 5 5.5 7.5" />
          </svg>
          Ready to leave <span className="tabular-nums text-ink">{ready}</span>
        </li>
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 10 10" className={cn("size-2.5", TONE_TEXT.warn)} aria-hidden="true" fill="currentColor">
            <path d="M4.4 1.2a.7.7 0 0 1 1.2 0l3.8 7a.7.7 0 0 1-.6 1H1.2a.7.7 0 0 1-.6-1Z" />
          </svg>
          Early-warning alerts <span className="tabular-nums text-ink">{alerts}</span>
        </li>
        <li>
          Leaving today <span className="tabular-nums text-ink">{leaving}</span>
        </li>
      </ul>
    </div>
  );
}

/** Health-system view: one hospital's numbers instead of its beds. */
export function SiteCard({ name, beds, kpi, status }: { name: string; beds: number; kpi: SiteKpis; status: Status }) {
  const free = Math.max(0, beds - kpi.occupied);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-ink">{name}</p>
          <p className="text-xs text-muted">{beds} staffed beds</p>
        </div>
        <div className="text-right">
          <p className={cn("text-2xl font-light tabular-nums leading-none tracking-tight", status === "normal" ? "text-ink" : statusText(status))}>
            {kpi.occ.toFixed(0)}
            <span className="ml-0.5 text-sm text-dim">%</span>
          </p>
          <StatusBadge status={status} className="mt-1" label={status === "critical" ? "Full" : status === "watch" ? "Nearly full" : "Has room"} />
        </div>
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
        <span className="bg-[#6d4bff] dark:bg-[#8a6cff]" style={{ width: `${(kpi.occupied / beds) * 100}%` }} />
        <span className="bg-[#d98a00] dark:bg-[#f5a623]" style={{ width: `${(Math.min(kpi.dirty, free) / beds) * 100}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Reading label="Free beds" value={String(Math.max(0, free - kpi.dirty))} />
        <Reading label="To clean" value={String(kpi.dirty)} />
        <Reading label="ED waiting" value={String(kpi.wait)} />
        <Reading label="ED boarders" value={String(kpi.board)} status={kpi.board > 15 ? "watch" : "normal"} />
      </div>
    </div>
  );
}

/** The surge-plan prompt: appears when the forecast passes 100%, and stays as a status line while the plan runs. */
export function SurgePrompt({
  active,
  since,
  by,
  peak,
  peakAt,
  scenario,
  onOpen,
  onStandDown,
  disabled,
}: {
  active: boolean;
  since: string;
  by: "auto" | "user" | null;
  peak: number;
  peakAt: string;
  scenario: boolean;
  onOpen: () => void;
  onStandDown: () => void;
  disabled: boolean;
}) {
  if (active)
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <StatusIcon status="normal" className="mt-0.5 size-4" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Surge plan active since {since}</p>
            <p className="text-xs text-muted">{by === "auto" ? "Opened by the command center. " : ""}Surge beds are open and discharges are being pulled forward</p>
          </div>
        </div>
        {!scenario && (
          <button type="button" onClick={onStandDown} disabled={disabled} className={CONTROL}>
            Stand down
          </button>
        )}
      </div>
    );
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#e5384c] bg-surface p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#ff5d6c]" role="status">
      <div className="flex min-w-0 items-start gap-3">
        <StatusIcon status="critical" className="mt-0.5 size-4" />
        <div className="min-w-0">
          <p className={cn("text-sm font-semibold", statusText("critical"))}>
            Forecast {peak.toFixed(0)}% at {peakAt}
          </p>
          <p className="text-xs text-muted">The surge plan opens 24 surge beds and pulls discharges forward</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpen}
        disabled={disabled}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand bg-brand px-3 text-xs font-medium text-white transition enabled:hover:bg-brand2 disabled:opacity-50"
      >
        Open surge plan
      </button>
    </div>
  );
}

/** Replay controls: play or pause, and a scrubber over the recorded day. */
export function ReplayBar({
  index,
  count,
  playing,
  time,
  onToggle,
  onSeek,
}: {
  index: number;
  count: number;
  playing: boolean;
  time: string;
  onToggle: () => void;
  onSeek: (index: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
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
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cn(LABEL, "shrink-0")}>Replay time</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, count - 1)}
          value={index}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="h-2 min-w-0 flex-1 cursor-pointer accent-brand"
          aria-valuetext={time}
        />
        <span className="w-[5.5rem] shrink-0 text-right font-mono text-sm tabular-nums text-ink">{time}</span>
      </label>
    </div>
  );
}

/** Play, pause and scrub the real season, a week at a time. */
export function SeasonBar({
  week,
  count,
  playing,
  label,
  disabled,
  onToggle,
  onSeek,
}: {
  week: number;
  count: number;
  playing: boolean;
  label: string;
  disabled: boolean;
  onToggle: () => void;
  onSeek: (week: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
      <button type="button" onClick={onToggle} aria-pressed={playing} disabled={disabled} className={cn(CONTROL, "shrink-0 disabled:opacity-60")}>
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
        {playing ? "Pause season" : "Play season"}
      </button>
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cn(LABEL, "shrink-0")}>Season week</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, count - 1)}
          value={week}
          disabled={disabled}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="h-2 min-w-0 flex-1 cursor-pointer accent-brand disabled:cursor-default"
          aria-valuetext={label}
        />
      </label>
      <span className="shrink-0 font-mono text-sm tabular-nums text-ink sm:w-[11.5rem] sm:text-right">{label}</span>
    </div>
  );
}

export function HeatLegend({ stops }: { stops: { code: string; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Colour key, share of staffed beds full">
      {stops.map((s) => (
        <Key key={s.label} color={s.code} label={s.label} />
      ))}
    </ul>
  );
}

/**
 * Patients per nurse as a bullet bar: green to the target, amber to 15% over, red beyond, with the target as a line.
 * HTML, because eight charts this small would be mostly trial watermark.
 */
export function StaffBullet({ ratio, target, bar, ink, mode, label }: { ratio: number; target: number; bar: string; ink: string; mode: "dark" | "light"; label: string }) {
  const max = Math.ceil(target * 1.6);
  const at = (v: number) => Math.max(0, Math.min(100, (v / max) * 100));
  return (
    <div role="img" aria-label={label} className="flex items-center gap-2">
      <div className="relative h-5 min-w-0 flex-1 overflow-hidden rounded-sm">
        <span className="absolute inset-y-0 left-0" style={{ width: `${at(target)}%`, background: `${toneHex("ok", mode)}38` }} />
        <span className="absolute inset-y-0" style={{ left: `${at(target)}%`, width: `${at(target * 1.15) - at(target)}%`, background: `${toneHex("warn", mode)}42` }} />
        <span className="absolute inset-y-0 right-0" style={{ left: `${at(target * 1.15)}%`, background: `${toneHex("bad", mode)}42` }} />
        <span className="absolute inset-y-[6px] left-0 rounded-r-sm" style={{ width: `${at(ratio)}%`, background: bar }} />
        <span className="absolute inset-y-[2px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: `${at(target)}%`, background: ink }} />
      </div>
      <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums text-ink">{ratio.toFixed(1)}</span>
    </div>
  );
}
