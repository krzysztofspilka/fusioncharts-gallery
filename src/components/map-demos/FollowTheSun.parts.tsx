"use client";

import { memo, useEffect, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, TONE_TEXT, type SpeedOption } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import { makeDataTable, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CANDLE_SCHEMA, candleSource, MARKER, movePct, nextLine, NIGHT, PHASE_WORD, STATE_COLOR, STATE_LABEL, SUN } from "./FollowTheSun.charts";
import { STATE_ORDER, type MarketPhase, type MarketStatus, type SpeedId } from "./FollowTheSun.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/* ---------------------------------------------------------------- transport */

/** Real time up to an hour a second. */
export const SPEEDS: SpeedOption<SpeedId>[] = [
  { value: "1", label: "1×" },
  { value: "60", label: "60×" },
  { value: "600", label: "600×" },
  { value: "3600", label: "3,600×" },
];

/** Back to the real clock. */
export function NowButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={CONTROL}>
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4.8V8l2.2 1.4" />
      </svg>
      Now
    </button>
  );
}

/* ---------------------------------------------------------------- market state */

const PHASE_TONE: Record<MarketPhase, string> = {
  open: TONE_TEXT.ok,
  lunch: TONE_TEXT.warn,
  pre: "text-muted",
  post: "text-muted",
  closed: "text-muted",
};

export function PhaseIcon({ phase, className }: { phase: MarketPhase; className?: string }) {
  const common = { viewBox: "0 0 16 16", className: cn("size-3.5 shrink-0", PHASE_TONE[phase], className), "aria-hidden": true } as const;
  if (phase === "open")
    return (
      <svg {...common} fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <circle cx="8" cy="8" r="3" stroke="none" />
        <path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M3.5 12.5l1.1-1.1M11.4 4.6l1.1-1.1" fill="none" />
      </svg>
    );
  if (phase === "lunch")
    return (
      <svg {...common} fill="currentColor">
        <rect x="4" y="3" width="2.8" height="10" rx="1" />
        <rect x="9.2" y="3" width="2.8" height="10" rx="1" />
      </svg>
    );
  if (phase === "pre")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <circle cx="8" cy="8" r="5.6" strokeDasharray="2.2 2" />
        <path d="M8 5.2V8l1.8 1.2" />
      </svg>
    );
  return (
    <svg {...common} fill="currentColor">
      <path d="M10.6 2.4a5.8 5.8 0 1 0 3 9.6 5 5 0 0 1-3-9.6Z" />
    </svg>
  );
}

export const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function MoveText({ move, className }: { move: number; className?: string }) {
  const tone = move > 0.0005 ? TONE_TEXT.ok : move < -0.0005 ? TONE_TEXT.bad : "text-muted";
  return <span className={cn("font-mono tabular-nums", tone, className)}>{movePct(move)}</span>;
}

/* ---------------------------------------------------------------- session board */

export const SessionBoard = memo(function SessionBoard({
  markets,
  selected,
  t,
  seconds,
  onPick,
}: {
  markets: MarketStatus[];
  selected: string;
  t: number;
  seconds: boolean;
  onPick: (id: string) => void;
}) {
  return (
    <ul className="grid gap-x-3 gap-y-0.5 sm:grid-cols-2 2xl:grid-cols-1">
      {markets.map((m) => {
        const active = m.ex.id === selected;
        return (
          <li key={m.ex.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onPick(m.ex.id)}
              className={cn(
                "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg border px-2.5 py-1 text-left transition",
                active ? "border-brand bg-brand/10" : "border-transparent hover:bg-surface2",
              )}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[13px] font-medium leading-tight text-ink">
                  <PhaseIcon phase={m.phase} />
                  <span className="truncate">{m.ex.city}</span>
                </span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted">
                  <span className={PHASE_TONE[m.phase]}>{PHASE_WORD[m.phase]}</span>, {lower(nextLine(m, t, seconds))}
                </span>
              </span>
              <MoveText move={m.move} className="text-[13px]" />
            </button>
          </li>
        );
      })}
    </ul>
  );
});

/* ---------------------------------------------------------------- legend */

function Swatch({ color, alpha = 1, ring }: { color: string; alpha?: number; ring?: string }) {
  return <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color, opacity: alpha, boxShadow: ring ? `inset 0 0 0 1.5px ${ring}` : undefined }} aria-hidden="true" />;
}

export function MapLegend({ mode }: { mode: ChartMode }) {
  const states = STATE_COLOR[mode];
  const marker = MARKER[mode];
  const night = NIGHT[mode];
  return (
    <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-2 text-xs text-muted">
      <div className="min-w-0">
        <p className={LABEL}>Local business hours</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          {STATE_ORDER.map((s) => (
            <li key={s} className="inline-flex items-center gap-1.5">
              <Swatch color={states[s]} />
              {STATE_LABEL[s]}
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Exchanges</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: marker.open, boxShadow: `0 0 0 1.5px ${marker.ring}` }} aria-hidden="true" />
            Trading
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: marker.lunch }} aria-hidden="true" />
            Lunch break
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ backgroundColor: `${marker.closed}59`, boxShadow: `0 0 0 1.2px ${marker.closed}` }} aria-hidden="true" />
            Closed
          </li>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Sun</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: SUN, boxShadow: `0 0 0 3px ${SUN}38` }} aria-hidden="true" />
            Overhead
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="flex h-2.5 w-7 overflow-hidden rounded-sm border border-line" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className="flex-1" style={{ backgroundColor: night.color, opacity: 1 - (1 - night.alpha / 100) ** n }} />
              ))}
            </span>
            Twilight to night
          </li>
        </ul>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- intraday candles (FusionTime) */

const TIME_PACKS: Pack[] = ["timeseries"];

/**
 * FusionTime needs a DataTable, which is built asynchronously, so this chart keeps its own
 * instance: it mounts once per theme and swaps in a fresh table whenever `refresh` changes.
 */
export const CandleChart = memo(function CandleChart({
  market,
  mode,
  refresh,
  rows,
  label,
  className,
}: {
  market: MarketStatus;
  mode: ChartMode;
  refresh: string;
  rows: (string | number)[][];
  label: string;
  className: string;
}) {
  const [first, setFirst] = useState<{ key: string; ds: object } | null>(null);
  const chart = useRef<FusionChartInstance | null>(null);
  const ready = useRef(false);
  const latest = useRef({ rows, market, mode });
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { rows, market, mode };
  });

  useEffect(() => {
    let active = true;
    ready.current = false;
    chart.current = null;
    const { rows: r, market: m, mode: md } = latest.current;
    makeDataTable(r, CANDLE_SCHEMA).then((table) => {
      if (active) setFirst({ key: mode, ds: candleSource(table, m, md) });
    });
    return () => {
      active = false;
    };
  }, [mode]);

  // New candles arrive every simulated minute; the chart takes at most one fresh table a second.
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (timer.current) return;
    const push = () => {
      timer.current = null;
      const c = chart.current as FusionChartInstance | null;
      if (!ready.current || !c || c.disposed || busy.current) {
        timer.current = setTimeout(push, 400);
        return;
      }
      busy.current = true;
      last.current = performance.now();
      const { rows: r, market: m, mode: md } = latest.current;
      makeDataTable(r, CANDLE_SCHEMA).then((table) => {
        busy.current = false;
        const now = chart.current as FusionChartInstance | null;
        if (ready.current && now && !now.disposed) now.setJSONData(candleSource(table, m, md));
      });
    };
    timer.current = setTimeout(push, Math.max(0, 1000 - (performance.now() - last.current)));
  }, [refresh]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );

  if (!first || first.key !== mode) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <div role="img" aria-label={label} className={className}>
      <FusionRender
        key={first.key}
        packs={TIME_PACKS}
        type="timeseries"
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={first.ds}
        onRender={(c) => {
          chart.current = c;
          c.addEventListener?.("renderComplete", () => {
            ready.current = true;
          });
        }}
      />
    </div>
  );
});
