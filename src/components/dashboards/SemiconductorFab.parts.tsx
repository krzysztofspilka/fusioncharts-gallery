import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CONTROL, StatusBadge, StatusIcon, statusText, TimeSeriesChart, type Status } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { BIN_COLORS, SPC_SCHEMA, spcRows, spcSource, type SpcInput } from "@/components/dashboards/SemiconductorFab.charts";
import { BASE_MS, BINS, chamberName, clock, dayClock, LOT_WAFERS, minuteOfMs, PRODUCTS, SIG_LABEL, type LotView } from "@/components/dashboards/SemiconductorFab.sim";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Simulated minutes of every "17 Dec 06:12" time in a FusionTime tooltip. */
function tooltipMinutes(text: string): number[] {
  const year = new Date(BASE_MS).getUTCFullYear();
  return [...text.matchAll(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{2}):(\d{2})/g)].flatMap((m) => {
    const month = MONTHS.indexOf(m[2]);
    return month < 0 ? [] : [(Date.UTC(year, month, Number(m[1]), Number(m[3]), Number(m[4])) - BASE_MS) / 60000];
  });
}

const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/** False once FusionCharts has disposed an instance: dispose strips its methods. */
export function Key({ color, label, shape = "square", value }: { color: string; label: string; shape?: "square" | "line" | "dash" | "dot"; value?: string }) {
  let mark: ReactNode;
  if (shape === "line" || shape === "dash")
    mark = (
      <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
        <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={shape === "dash" ? "3 2.5" : undefined} strokeLinecap="round" />
      </svg>
    );
  else if (shape === "dot") mark = <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />;
  else mark = <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
  return (
    <li className="inline-flex items-center gap-1.5">
      {mark}
      <span>{label}</span>
      {value !== undefined && <span className="tabular-nums text-ink">{value}</span>}
    </li>
  );
}

export function Reading({ label, value, unit, status, note, color }: { label: string; value: string; unit?: string; status?: Status; note?: string; color?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        {flagged && <StatusIcon status={status} className="size-3" />}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
      {note && <p className="mt-0.5 truncate text-xs text-muted">{note}</p>}
    </div>
  );
}

export function BandKey({ bands, label }: { bands: { code: string; label: string }[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label={label}>
      {bands.map((b) => (
        <Key key={b.label} color={b.code} label={b.label} />
      ))}
    </ul>
  );
}

export function ReplayBar({ index, count, playing, time, onToggle, onSeek }: { index: number; count: number; playing: boolean; time: string; onToggle: () => void; onSeek: (index: number) => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5">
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

/* SPC chart -------------------------------------------------------------------------------- */

/**
 * The three stacked SPC charts. FusionTime needs a DataTable, built asynchronously, so this chart
 * manages its own instance: it draws once per theme and layout, then takes new data through
 * setJSONData, never while it is still drawing.
 */
export function SpcChart({
  input,
  dataKey,
  mode,
  narrow,
  label,
  onPick,
}: {
  input: SpcInput;
  dataKey: string;
  mode: ChartMode;
  narrow: boolean;
  label: string;
  onPick: (from: number, to: number) => void;
}) {
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  const [events] = useState<FusionRenderProps["events"]>(() => ({
    dataMarkerClick: (e, args) => {
      const a = (args ?? e.data) as { timestamp?: number; binStart?: number; binEnd?: number } | undefined;
      const at = a?.timestamp ?? a?.binStart;
      if (typeof at === "number" && Number.isFinite(at)) pick.current(minuteOfMs(at), minuteOfMs(a?.binEnd ?? at + 60000));
    },
  }));

  // FusionTime line plots fire no click event, but their tooltip names the hovered bin. A click reads it back.
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const onClick = () => {
      const tip = [...el.querySelectorAll('[class*="tooltext-time"]')].find((x) => x.getBoundingClientRect().width > 0);
      const [from, to] = tooltipMinutes(tip?.textContent ?? "");
      if (from !== undefined) pick.current(from, to ?? from + 1);
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, []);

  return (
    <div ref={host}>
      <TimeSeriesChart
        label={label}
        className="h-[460px] w-full sm:h-[520px] xl:h-[600px]"
        mountKey={`${mode}-${narrow}`}
        dataKey={dataKey}
        build={() => makeDataTable(spcRows(input.points, input.from, input.to), SPC_SCHEMA).then((table) => spcSource(table, input, mode, narrow))}
        events={events}
        interactive
      />
    </div>
  );
}

/* Lot card and wafer strip ----------------------------------------------------------------- */

export function LotCard({ lot, status, mode }: { lot: LotView; status: Status; mode: ChartMode }) {
  const prod = PRODUCTS[lot.product];
  const drop = lot.base - lot.yield;
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-base font-semibold text-ink">
          <span className="font-mono">{lot.id}</span>
          {status !== "normal" && <StatusBadge status={status} />}
          {lot.hold && <StatusBadge status="watch" label="On hold" />}
        </p>
        <p className="text-xs text-muted">
          {prod.name}, {dayClock(lot.t)}
        </p>
      </div>
      <p className="text-xs text-muted">
        Ran on {chamberName(lot.ch)}. Signature {SIG_LABEL[lot.sig].toLowerCase()}
        {lot.hold ? `. On hold since ${clock(lot.hold.t)}, ${/^[A-Z]{2,}/.test(lot.hold.reason) ? lot.hold.reason : lot.hold.reason.toLowerCase()}` : ""}
      </p>
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-surface2/60 p-3">
        <Reading label="Lot yield" value={lot.yield.toFixed(1)} unit="%" status={drop > 3 ? "watch" : "normal"} />
        <Reading label="Baseline" value={lot.base.toFixed(1)} unit="%" />
        <Reading label="Wafers" value={String(LOT_WAFERS)} />
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-label="Test bins">
        {BINS.map((b, i) => (
          <Key key={b} color={BIN_COLORS[mode][i]} label={b} />
        ))}
      </ul>
    </div>
  );
}

const yieldTone = (y: number, base: number): Status => (y < base - 8 ? "critical" : y < base - 3 ? "watch" : "normal");

export function WaferStrip({ yields, base, selected, onSelect }: { yields: number[]; base: number; selected: number; onSelect: (w: number) => void }) {
  // Keyboard as in the WAI-ARIA radio group pattern, like the kit's Segmented: Tab reaches the chosen wafer, arrows, Home and End choose.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, w: number) => {
    const last = yields.length - 1;
    const moves: Partial<Record<string, number>> = { ArrowRight: w + 1, ArrowDown: w + 1, ArrowLeft: w - 1, ArrowUp: w - 1, Home: 0, End: last };
    const to = moves[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = to > last ? 0 : to < 0 ? last : to;
    onSelect(next);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div>
      <p className={cn(LABEL, "mb-1.5")}>Wafers in this lot, die yield</p>
      <div className="grid grid-cols-5 gap-1 sm:grid-cols-9" role="radiogroup" aria-label="Wafer">
        {yields.map((y, w) => {
          const st = yieldTone(y, base);
          return (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={w === selected}
              tabIndex={w === selected ? 0 : -1}
              aria-label={`Wafer ${w + 1}, ${y.toFixed(1)}% die yield${st !== "normal" ? `, ${st}` : ""}`}
              onClick={() => onSelect(w)}
              onKeyDown={(e) => onKeyDown(e, w)}
              className={cn(
                "flex h-9 flex-col items-center justify-center rounded-md border text-[11px] leading-none tabular-nums transition pointer-coarse:h-10",
                w === selected ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:bg-control-hover",
              )}
            >
              <span className="text-[10px] text-dim">{w + 1}</span>
              <span className={cn("mt-0.5 inline-flex items-center gap-0.5", st !== "normal" && statusText(st))}>
                {st !== "normal" && <StatusIcon status={st} className="size-2.5" />}
                {y.toFixed(0)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
