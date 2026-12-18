"use client";

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { MAP_REDRAW_GAP, useChartsReady, type MapInstance, type MapScale } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { ACTS, BLOCS, COUNTRIES } from "./SongContest.data";
import { BASE_H, BASE_W, MAP_ALIAS, MAP_TYPE, MARKER_XY, type MapFit } from "./SongContest.geo";
import { ACT_OF, flowsAt, N, pairFlows, scoresAt, standings, type Contest, type Direction, type Flow, type View } from "./SongContest.sim";
import {
  AWAY,
  BLOC_COLOR,
  fmt,
  INK,
  JURY,
  mapSource,
  ON_TWELVE,
  ordinal,
  possessive,
  RAMP,
  TELE,
  TWELVE,
  VOTER,
  type MapFrame,
} from "./SongContest.charts";
import styles from "./SongContest.module.css";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

/* The map. */

export interface MapView extends Omit<MapFrame, "scale" | "k"> {
  /** Flights are drawn only while a vote plays out slowly enough to follow. */
  flightMs: number | null;
}

/**
 * The FusionMaps Europe map. It mounts once, cropped to Reykjavik to Malta, and every vote after
 * that goes in through setJSONData. The flights that carry each vote out are an SVG layer on top,
 * drawn in the map's own base units.
 */
export const VoteMap = memo(function VoteMap({ view, fit, onSelect, label }: { view: MapView; fit: MapFit; onSelect: (c: number) => void; label: string }) {
  const ready = useChartsReady(MAP_PACKS, MAP_ALIAS);
  return (
    <div className="relative overflow-hidden rounded-xl" style={{ width: fit.width, height: fit.height, backgroundColor: view.mode === "dark" ? "#101219" : "#f6f7fa" }} role="group" aria-label={label}>
      {ready ? <MountedMap view={view} fit={fit} onSelect={onSelect} /> : <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
});

function MountedMap({ view, fit, onSelect }: { view: MapView; fit: MapFit; onSelect: (c: number) => void }) {
  const { k, left, top } = fit;
  const [scale, setScale] = useState<MapScale | null>(null);
  const input: MapFrame = { ...view, k, scale };
  const key = `${view.step}|${view.phase}|${view.view}|${view.mode}|${view.narrow}|${view.sel}|${view.dir}|${k}|${scale ? `${scale.s.toFixed(4)},${scale.tx.toFixed(1)},${scale.ty.toFixed(1)}` : "-"}`;

  const [dataSource] = useState(() => mapSource(input));
  const chartRef = useRef<MapInstance | null>(null);
  const shown = useRef(key);
  const busy = useRef<number | null>(null);
  const pending = useRef<{ key: string; build: () => object } | null>(null);
  const latest = useRef(onSelect);
  const selected = useRef(view.sel);
  useEffect(() => {
    latest.current = onSelect;
    selected.current = view.sel;
  });

  // setJSONData closes an open tooltip, so a redraw waits (up to ten seconds) while the pointer rests on a country, badge or flow.
  const hovering = useRef<number | null>(null);
  const lastStart = useRef(0);
  const gapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const push = useRef((next: { key: string; build: () => object }) => {
    const chart = chartRef.current;
    const now = performance.now();
    if (!chart || chart.disposed || (busy.current !== null && now - busy.current < 1500) || (hovering.current !== null && now - hovering.current < 10000)) {
      pending.current = next;
      return;
    }
    // A full redraw repaints every country: at most one every MAP_REDRAW_GAP ms, the newest vote winning, so fast play never floods the main thread.
    const wait = MAP_REDRAW_GAP - (now - lastStart.current);
    if (wait > 0) {
      pending.current = next;
      gapTimer.current ??= setTimeout(() => {
        gapTimer.current = null;
        const held = pending.current;
        if (held && held.key !== shown.current) push.current(held);
      }, wait);
      return;
    }
    pending.current = null;
    shown.current = next.key;
    busy.current = lastStart.current = now;
    chart.setJSONData(next.build());
  });
  const release = useRef(() => {
    hovering.current = null;
    const next = pending.current;
    if (next && next.key !== shown.current) setTimeout(() => push.current(next), 0);
  });

  const events = useMemo(() => {
    const read = (chart: MapInstance) => {
      const sp = chart.apiInstance?.config?.scalingParams;
      if (!sp || !Number.isFinite(sp.sFactor) || sp.sFactor <= 0) return;
      setScale((prev) => (prev && Math.abs(prev.s - sp.sFactor) < 1e-6 && prev.tx === sp.translateX && prev.ty === sp.translateY ? prev : { s: sp.sFactor, tx: sp.translateX, ty: sp.translateY }));
    };
    const over = () => {
      hovering.current = performance.now();
    };
    const out = () => release.current();
    const pick = (id: string) => {
      const m = /^m(\d+)$/i.exec(id);
      if (m) latest.current(Number(m[1]));
    };
    return {
      renderComplete: (e: { sender: FusionChartInstance }) => {
        const chart = e.sender as MapInstance;
        chartRef.current = chart;
        busy.current = null;
        read(chart);
        const next = pending.current;
        if (next && next.key !== shown.current) setTimeout(() => push.current(next), 0);
        else pending.current = null;
      },
      resized: (e: { sender: FusionChartInstance }) => read(e.sender as MapInstance),
      entityRollOver: over,
      markerRollOver: over,
      connectorRollOver: over,
      entityRollOut: out,
      markerRollOut: out,
      connectorRollOut: out,
      entityClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "");
        const c = COUNTRIES.findIndex((x) => x.id === id);
        if (c >= 0) latest.current(c);
      },
      markerClick: (_e: unknown, args?: unknown) => pick(String((args as { id?: string } | undefined)?.id ?? "")),
      // A flow opens the country at its far end: the receiver of a jury's points, the voter behind a televote.
      connectorClick: (_e: unknown, args?: unknown) => {
        const a = args as { fromMarkerId?: string; toMarkerId?: string } | undefined;
        const to = String(a?.toMarkerId ?? "");
        const from = String(a?.fromMarkerId ?? "");
        pick(selected.current !== null && to.toLowerCase() === `m${selected.current}` ? from : to);
      },
    };
  }, []);

  useEffect(() => {
    if (key === shown.current) return;
    const snapshot = input;
    push.current({ key, build: () => mapSource(snapshot) });
  });

  useEffect(
    () => () => {
      chartRef.current = null;
      if (gapTimer.current) clearTimeout(gapTimer.current);
    },
    [],
  );

  return (
    <>
      <div className="absolute" style={{ left, top, width: BASE_W * k, height: BASE_H * k }} onPointerLeave={() => release.current()}>
        <FusionRender packs={MAP_PACKS} map={MAP_ALIAS} type={MAP_TYPE} width={BASE_W * k} height={BASE_H * k} dataFormat="json" dataSource={dataSource} events={events} />
      </div>
      {scale && <Flights view={view} scale={scale} left={left} top={top} />}
    </>
  );
}

/**
 * The moving layer: each vote's points draw out from voter to receiver along the line the
 * FusionMaps connector will take, the 12 last and brightest, then fade as the connectors land.
 */
function Flights({ view, scale, left, top }: { view: MapView; scale: MapScale; left: number; top: number }) {
  const { ct, step, mode, narrow, sel, flightMs } = view;
  const s = scale.s;
  const px = (n: number) => n / s;
  const spot = (() => {
    const st = ct.steps[step];
    return st?.kind === "jury" ? st.voter : st?.kind === "tele" ? st.finalist : st?.kind === "final" ? ct.winner : null;
  })();
  const final = ct.steps[step]?.kind === "final";
  const flows: Flow[] = sel === null && flightMs ? flowsAt(ct, step, view.view) : [];
  const order = [...flows].sort((a, b) => a.points - b.points);
  const twelve = flows.filter((f) => f.points === 12);
  const dur = flightMs ?? 0;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
      <g transform={`translate(${left + scale.tx} ${top + scale.ty}) scale(${s})`}>
        {spot !== null && !final && view.phase !== "faded" && flightMs !== null && (
          <circle key={`beat-${step}`} className={styles.beat} cx={MARKER_XY[spot].x} cy={MARKER_XY[spot].y} r={px(narrow ? 15 : 26)} fill="none" stroke={view.phase === "pre" && ct.steps[step]?.kind === "tele" ? TELE[mode] : INK[mode]} strokeOpacity={0.5} strokeWidth={px(1.5)} />
        )}
        {flightMs !== null && view.phase === "pre" && (
          <g key={`fl-${step}-${view.view}`}>
            {order.map((f, i) => {
              const a = MARKER_XY[f.from];
              const b = MARKER_XY[f.to];
              const color = f.points === 12 ? TWELVE[mode] : f.kind === "jury" ? JURY[mode] : TELE[mode];
              const width = px((narrow ? 0.6 + f.points * 0.16 : 0.8 + f.points * 0.34) * (f.points === 12 ? 1.4 : 1));
              const delay = f.points === 12 ? dur * 0.42 : (i / Math.max(1, order.length)) * dur * 0.35;
              const d = `M${a.x.toFixed(2)} ${a.y.toFixed(2)}L${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
              const style = { "--dur": `${Math.round(dur * 0.6)}ms`, "--delay": `${Math.round(delay)}ms` } as CSSProperties;
              return (
                <g key={`${f.from}-${f.to}-${f.kind}`}>
                  {f.points === 12 && <path className={styles.flight} style={style} d={d} pathLength={100} fill="none" stroke={color} strokeOpacity={0.3} strokeWidth={width * 3.2} strokeLinecap="round" />}
                  <path className={styles.flight} style={style} d={d} pathLength={100} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
                </g>
              );
            })}
          </g>
        )}
        {flightMs !== null &&
          view.phase === "landed" &&
          twelve.map((f) => (
            <circle key={`burst-${step}-${f.from}-${f.to}`} className={styles.burst} style={{ "--dur": "1100ms" } as CSSProperties} cx={MARKER_XY[f.to].x} cy={MARKER_XY[f.to].y} r={px(16)} fill="none" stroke={TWELVE[mode]} strokeWidth={px(2)} />
          ))}
        {final &&
          flightMs !== null &&
          [0, 1, 2].map((i) => (
            <circle
              key={`win-${step}-${i}`}
              className={styles.burst}
              style={{ "--dur": "1600ms", "--delay": `${i * 380}ms` } as CSSProperties}
              cx={MARKER_XY[ct.winner].x}
              cy={MARKER_XY[ct.winner].y}
              r={px(34)}
              fill="none"
              stroke={TWELVE[mode]}
              strokeWidth={px(2.4)}
            />
          ))}
      </g>
    </svg>
  );
}

/* Keys, drawn in HTML: FusionCharts gradient legends misbehave in narrow boxes. */

export function MapKey({ mode, selected, className }: { mode: ChartMode; selected: boolean; className?: string }) {
  const stops = RAMP.map((r, i) => `${r[mode]} ${(i / (RAMP.length - 1)) * 100}%`).join(", ");
  return (
    <div className={cn("flex flex-wrap items-end gap-x-8 gap-y-3 text-xs text-muted", className)}>
      <div className="min-w-0">
        <p className={LABEL}>Points so far</p>
        <div className="mt-1.5 h-2.5 w-52 max-w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${stops})` }} aria-hidden="true" />
        <div className="mt-1 flex w-52 max-w-full justify-between font-mono text-[11px] tabular-nums text-dim">
          {RAMP.map((r) => (
            <span key={r.value}>{r.value === 600 ? "600+" : r.value}</span>
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-1">
        <LineKey color={JURY[mode]} label={selected ? "Jury points" : "Jury points, thicker for more"} />
        <LineKey color={TELE[mode]} label="Televote points" />
        {selected ? <LineKey color={INK[mode]} label="Both jury and televote" /> : <LineKey color={TWELVE[mode]} label="Twelve points" glow />}
      </ul>
      <ul className="flex flex-col gap-1">
        <SwatchKey color={VOTER[mode]} label="Votes, not in the final" />
        <SwatchKey color={AWAY[mode]} label="Not taking part" border />
      </ul>
    </div>
  );
}

function LineKey({ color, label, glow = false }: { color: string; label: string; glow?: boolean }) {
  return (
    <li className="inline-flex items-center gap-2">
      <svg width="22" height="8" viewBox="0 0 22 8" aria-hidden="true">
        {glow && <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeOpacity="0.3" strokeWidth="7" strokeLinecap="round" />}
        <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {label}
    </li>
  );
}

function SwatchKey({ color, label, border = false }: { color: string; label: string; border?: boolean }) {
  return (
    <li className="inline-flex items-center gap-2">
      <span className={cn("h-3 w-4 rounded-sm", border && "border border-line-strong")} style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </li>
  );
}

export function BlocKey({ mode }: { mode: ChartMode }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Voting blocs">
      {BLOCS.map((b) => (
        <li key={b.id} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: BLOC_COLOR[b.id][mode] }} aria-hidden="true" />
          {b.label}
        </li>
      ))}
    </ul>
  );
}

export function SeriesKey({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
      {items.map((it) => (
        <li key={it.label} className="inline-flex items-center gap-1.5">
          <span className="h-3 w-2 rounded-sm" style={{ backgroundColor: it.color }} aria-hidden="true" />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** Progress of the evening: how many juries have voted and how many televote totals are out. */
export function VotingProgress({ ct, step }: { ct: Contest; step: number }) {
  const juries = ct.juryStep.filter((s) => s <= step).length;
  const tele = ACTS.filter((a) => ct.teleStep[COUNTRIES.findIndex((c) => c.code === a.code)] <= step).length;
  return (
    <div className="mb-3 grid grid-cols-2 gap-3">
      <Bar label="Juries" value={juries} max={N} color="bg-[#b86e00] [[data-theme=dark]_&]:bg-[#f5a623]" />
      <Bar label="Televote" value={tele} max={ACTS.length} color="bg-[#0b8a75] [[data-theme=dark]_&]:bg-[#5fdcc0]" />
    </div>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className={LABEL}>{label}</span>
        <span className="font-mono text-xs tabular-nums text-muted">
          {value} of {max}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-label={`${label} revealed`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <div className={cn("h-full rounded-full transition-[width] duration-300", color)} style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

/* The card beside the map: what is being read out right now, in words. */

function PointsChip({ points, kind, mode }: { points: number; kind: "jury" | "tele"; mode: ChartMode }) {
  const twelve = points === 12;
  return (
    <span
      className={cn("inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold tabular-nums", !twelve && "text-ink")}
      style={twelve ? { backgroundColor: TWELVE[mode], color: ON_TWELVE[mode] } : { boxShadow: `inset 0 0 0 1.5px ${kind === "jury" ? JURY[mode] : TELE[mode]}` }}
    >
      {points}
    </span>
  );
}

export function NowCard({
  ct,
  step,
  view,
  sel,
  dir,
  mode,
  animate,
  onDir,
  onClear,
  className,
}: {
  ct: Contest;
  step: number;
  view: View;
  sel: number | null;
  dir: Direction;
  mode: ChartMode;
  animate: boolean;
  onDir: (d: Direction) => void;
  onClear: () => void;
  className?: string;
}) {
  const s = ct.steps[step];
  const scores = scoresAt(ct, step, view);
  const order = standings(ct, step, view);
  const head = (eyebrow: string, title: ReactNode, sub?: ReactNode) => (
    <div>
      <p className={LABEL}>{eyebrow}</p>
      <p className="mt-1 text-lg font-semibold leading-tight tracking-tight text-ink">{title}</p>
      {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    </div>
  );

  let body: ReactNode;
  if (sel !== null) {
    const pairs = pairFlows(ct, step, view, sel, dir).reverse();
    const total = pairs.reduce((a, p) => a + p.jury + p.tele, 0);
    const act = ACT_OF[sel];
    body = (
      <>
        {head(
          "Following",
          COUNTRIES[sel].name,
          act ? `${act.artist}, “${act.song}”` : "Votes, not in the final",
        )}
        <div className="flex flex-wrap items-center gap-2">
          {act && (
            <div role="radiogroup" aria-label="Show points" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
              {(["received", "gave"] as Direction[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={dir === d}
                  onClick={() => onDir(d)}
                  className={cn("h-7 rounded-md px-2.5 text-xs font-medium transition", dir === d ? "bg-surface2 text-ink" : "text-muted hover:text-ink")}
                >
                  {d === "received" ? "Received" : "Gave"}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={onClear} className="h-8 rounded-lg border border-line px-2.5 text-xs font-medium text-ink transition hover:border-line-strong">
            Show the live vote
          </button>
        </div>
        <p className="text-sm text-muted">
          {pairs.length === 0
            ? dir === "received"
              ? "No points yet"
              : "Its points are not out yet"
            : dir === "received"
              ? `${fmt(total)} points from ${pairs.length} ${pairs.length === 1 ? "country" : "countries"}`
              : `${fmt(total)} points to ${pairs.length} ${pairs.length === 1 ? "country" : "countries"}`}
        </p>
        <ol className="max-h-[300px] space-y-1 overflow-y-auto pr-1" aria-label={dir === "received" ? "Points received" : "Points given"} tabIndex={0}>
          {pairs.map((p) => (
            <li key={p.other} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-ink">{COUNTRIES[p.other].name}</span>
              {p.jury > 0 && <PointsChip points={p.jury} kind="jury" mode={mode} />}
              {p.tele > 0 && <PointsChip points={p.tele} kind="tele" mode={mode} />}
            </li>
          ))}
        </ol>
      </>
    );
  } else if (s.kind === "jury") {
    const v = s.voter;
    const given = ct.jury[v]
      .map((p, c) => ({ c, p }))
      .filter((x) => x.p > 0)
      .sort((a, b) => b.p - a.p);
    const done = ct.juryStep.filter((x) => x <= step).length;
    body = (
      <>
        {head(`Jury ${done} of ${N}`, `${possessive(COUNTRIES[v].name)} jury`, view === "tele" ? "Jury points are hidden in the televote view" : undefined)}
        <ol className="space-y-1" aria-label={`${possessive(COUNTRIES[v].name)} jury points`}>
          {given.map((g, i) => (
            <li key={`${step}-${g.c}`} className={cn("flex items-center gap-2.5 text-sm", animate && styles.row)} style={animate ? ({ "--delay": `${g.p === 12 ? 900 : (given.length - 1 - i) * 55}ms` } as CSSProperties) : undefined}>
              <PointsChip points={g.p} kind="jury" mode={mode} />
              <span className={cn("min-w-0 flex-1 truncate", g.p === 12 ? "font-semibold text-ink" : "text-ink")}>{COUNTRIES[g.c].name}</span>
              <span className="font-mono text-xs tabular-nums text-muted">{scores[g.c]}</span>
            </li>
          ))}
        </ol>
      </>
    );
  } else if (s.kind === "tele") {
    const f = s.finalist;
    const from = flowsAt(ct, step, "tele");
    const twelves = from.filter((x) => x.points === 12).map((x) => COUNTRIES[x.from].name);
    const revealed = ct.teleStep.filter((x) => x >= 0 && x <= step).length;
    body = (
      <>
        {head(`Televote ${revealed} of ${ACTS.length}`, `Televote for ${COUNTRIES[f].name}`, view === "jury" ? "Televote points are hidden in the jury view" : `${ACT_OF[f]?.artist}, “${ACT_OF[f]?.song}”`)}
        <p className="text-5xl font-light tabular-nums tracking-tight text-ink">
          <span className="text-2xl text-dim">+</span>
          {ct.teleTotal[f]}
        </p>
        <p className="text-sm text-muted">
          From {from.length} countries. Now {ordinal(order.indexOf(f) + 1)} with {fmt(scores[f])} points
        </p>
        {twelves.length > 0 && (
          <div>
            <p className={LABEL}>Twelve points from</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {twelves.map((n) => (
                <li key={n} className="rounded-md px-1.5 py-0.5 text-xs font-medium" style={{ backgroundColor: TWELVE[mode], color: ON_TWELVE[mode] }}>
                  {n}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  } else if (s.kind === "final" || s.kind === "break") {
    const final = s.kind === "final";
    const lead = order[0];
    const second = order[1];
    const act = ACT_OF[lead];
    body = (
      <>
        {head(final ? "Result" : "After the juries", final ? `${COUNTRIES[lead].name} wins` : `${COUNTRIES[lead].name} leads`, act ? `${act.artist}, “${act.song}”` : undefined)}
        <p className="text-5xl font-light tabular-nums tracking-tight text-ink">
          {fmt(scores[lead])}
          <span className="ml-1.5 text-base text-dim">points</span>
        </p>
        <p className="text-sm text-muted">
          {scores[lead] - scores[second]} ahead of {COUNTRIES[second].name}
        </p>
        <ol className="space-y-1" aria-label="Top five">
          {order.slice(0, 5).map((c, i) => (
            <li key={c} className="flex items-center gap-2.5 text-sm">
              <span className="w-5 font-mono text-xs tabular-nums text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-ink">{COUNTRIES[c].name}</span>
              <span className="font-mono text-xs tabular-nums text-ink">{scores[c]}</span>
            </li>
          ))}
        </ol>
        {!final && <p className="text-sm text-muted">The televote comes next, from the lowest total to the highest</p>}
      </>
    );
  } else {
    body = (
      <>
        {head("Grand final", "Voting opens", `${N} juries announce first`)}
        <p className="text-sm text-muted">Every country gives two sets of points, from 12 down to 1. One set comes from its jury and one from its viewers.</p>
        <p className="text-sm text-muted">The televote totals come after the juries, from the lowest to the highest.</p>
      </>
    );
  }

  const standing = sel === null && (s.kind === "jury" || s.kind === "tele");
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface2/40 p-4", className)}>
      {body}
      {standing && (
        <div className="mt-auto border-t border-line pt-3">
          <p className={LABEL}>Top 3 now</p>
          <ol className="mt-1.5 space-y-1">
            {order.slice(0, 3).map((c, i) => (
              <li key={c} className="flex items-center gap-2.5 text-sm">
                <span className="w-5 font-mono text-xs tabular-nums text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{COUNTRIES[c].name}</span>
                <span className="font-mono text-xs tabular-nums text-ink">{scores[c]}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

