"use client";

import { memo, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { StatusIcon, useChartsReady, type MapScale } from "@/components/dashboards/kit";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { cn } from "@/lib/cn";
import { BASE, DEPARTMENTS, MAP_ALIAS, PLACES, routeAt, routeBetween, type Place } from "./GrandTour.geo";
import { DEPT_COLOR, GROUP_COLOR, INK, MUTED, RACED, SURFACE, TO_COME, waypointLabel } from "./GrandTour.charts";
import { gapText, GROUP_NAME, TEAMS, type GroupId, type GroupNow, type RadioItem, type Rider } from "./GrandTour.race";

const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

/* Map layout: the whole France map is drawn many times larger than its box and cropped to the stage. */

export interface Frame {
  /** Box height in px. */
  height: number;
  /** Chart size in px. */
  chartW: number;
  chartH: number;
  /** Chart offset inside the box. */
  left: number;
  top: number;
}

export function frameFor(win: { x0: number; y0: number; w: number; h: number }, boxW: number, maxH: number): Frame {
  const k = Math.min(boxW / win.w, maxH / win.h);
  const spare = boxW - win.w * k;
  return { height: Math.round(win.h * k), chartW: Math.round(BASE.w * k), chartH: Math.round(BASE.h * k), left: Math.round(-win.x0 * k + spare / 2), top: Math.round(-win.y0 * k) };
}

const MAP_PACKS = ["maps" as const];

/** The FusionMaps chart. It keeps its instance across data updates; a size change only resizes it. */
export const MapChart = memo(
  function MapChart({ width, height, build, events }: { width: number; height: number; build: () => object; events: FusionRenderProps["events"] }) {
    const ready = useChartsReady(MAP_PACKS, MAP_ALIAS);
    const [source] = useState(build);
    if (!ready) return <div className="h-full w-full animate-pulse bg-surface2" aria-hidden="true" />;
    return (
      <div style={{ width, height }}>
        <FusionRender packs={MAP_PACKS} map={MAP_ALIAS} type={`maps/${MAP_ALIAS}`} width={String(width)} height={String(height)} dataFormat="json" dataSource={source} events={events} />
      </div>
    );
  },
  (a, b) => a.width === b.width && a.height === b.height,
);

/* The moving layer: rider groups, the road between them and their labels, drawn in the chart's own pixels. */

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, size: number, weight = 600): number {
  if (typeof document === "undefined") return text.length * size * 0.6;
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * size * 0.6;
  measureCtx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
  return measureCtx.measureText(text).width;
}

function groupRadius(riders: number, narrow: boolean): number {
  return (5.5 + 10 * Math.sqrt(Math.min(150, riders) / 150)) * (narrow ? 0.75 : 1);
}

interface Placed {
  g: GroupNow;
  ax: number;
  ay: number;
  r: number;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  sub: string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Group labels as callout columns. Groups whose markers sit close together share one column, in race order,
 * beside the cluster; the column goes where it covers the least of the map's own waypoint labels and markers,
 * and stays inside the visible box. Leader lines tie each label to its marker.
 */
function layoutLabels(items: Placed[], view: Box, fixed: Box[]): Placed[] {
  const pad = 6;
  const gapY = 4;
  const reach = 70;
  const clusters: Placed[][] = [];
  for (const p of items) {
    const last = clusters[clusters.length - 1];
    const prev = last?.[last.length - 1];
    if (prev && Math.hypot(prev.ax - p.ax, prev.ay - p.ay) < reach) last.push(p);
    else clusters.push([p]);
  }
  const taken: Box[] = [...fixed, ...items.map((p) => ({ x: p.ax - p.r - 2, y: p.ay - p.r - 2, w: 2 * p.r + 4, h: 2 * p.r + 4 }))];
  const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  for (const cl of clusters) {
    const w = Math.max(...cl.map((p) => p.w));
    const h = cl.reduce((sum, p) => sum + p.h, 0) + gapY * (cl.length - 1);
    const minX = Math.min(...cl.map((p) => p.ax - p.r));
    const maxX = Math.max(...cl.map((p) => p.ax + p.r));
    const cy = cl.reduce((sum, p) => sum + p.ay, 0) / cl.length;
    let best = { x: maxX + 16, y: cy - h / 2, cost: Infinity };
    for (const side of [1, -1]) {
      for (const dist of [16, 44]) {
        const x = side > 0 ? maxX + dist : minX - dist - w;
        for (let k = 0; k < 15; k++) {
          const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12;
          const y = cy - h / 2 + dy;
          const col = { x, y, w, h };
          let cost = Math.abs(dy) * 2 + (dist - 16) * 3 + (side < 0 ? 24 : 0);
          if (x < view.x + pad || x + w > view.x + view.w - pad || y < view.y + pad || y + h > view.y + view.h - pad) cost += 1e6;
          for (const o of taken) cost += overlap(col, o) * 4;
          if (cost < best.cost) best = { x, y, cost };
        }
      }
    }
    // Never leave the box, even when no candidate was free.
    best.x = Math.max(view.x + pad, Math.min(view.x + view.w - pad - w, best.x));
    best.y = Math.max(view.y + pad, Math.min(view.y + view.h - pad - h, best.y));
    let y = best.y;
    for (const p of cl) {
      p.x = best.x;
      p.y = y;
      y += p.h + gapY;
    }
    taken.push({ x: best.x, y: best.y, w, h });
  }
  return items;
}

const px = (scale: MapScale, x: number, y: number) => ({ x: x * scale.s + scale.tx, y: y * scale.s + scale.ty });

function pathOf(points: { x: number; y: number }[], scale: MapScale): string {
  return points.map((p, i) => `${i ? "L" : "M"}${(p.x * scale.s + scale.tx).toFixed(1)},${(p.y * scale.s + scale.ty).toFixed(1)}`).join("");
}

export interface OverlayProps {
  groups: GroupNow[];
  scale: MapScale;
  mode: ChartMode;
  narrow: boolean;
  /** Glide time between ticks, ms. Zero after a jump in time. */
  glide: number;
  selected: GroupId;
  onSelect: (id: GroupId) => void;
  /** Kilometres the map's own route colouring has reached; the overlay draws the rest up to the head. */
  raced: number;
  /** Visible part of the chart, in chart pixels. */
  view: Box;
}

export function RaceOverlay({ groups, scale, mode, narrow, glide, selected, onSelect, raced, view }: OverlayProps) {
  const head = groups[0];
  const ink = INK[mode];
  const surface = SURFACE[mode];
  const fs = narrow ? 10 : 12;
  const transition = glide ? `transform ${glide}ms linear` : "none";

  const items: Placed[] = groups.map((g, i) => {
    const p = routeAt(g.km);
    const a = px(scale, p.x, p.y);
    const prev = i > 0 ? groups[i - 1] : null;
    const pp = prev ? px(scale, routeAt(prev.km).x, routeAt(prev.km).y) : null;
    const roomy = pp ? Math.hypot(pp.x - a.x, pp.y - a.y) > (narrow ? 56 : 78) : false;
    const text = `${g.name} ${g.riders}`;
    const sub = prev && !roomy ? `+${gapText(g.gapToPrev)}` : "";
    const w = textWidth(text, fs, 700) + (sub ? textWidth(sub, fs - 1, 500) + 8 : 0) + 28;
    return { g, ax: a.x, ay: a.y, r: groupRadius(g.riders, narrow), x: 0, y: 0, w, h: fs + 10, text, sub };
  });
  // The map's own waypoint labels, in chart pixels, so group labels stay clear of them.
  const wfs = narrow ? 9 : 12;
  const fixed: Box[] = PLACES.flatMap((pl) => {
    const { text, pos, radius } = waypointLabel(pl, narrow);
    const m = routeAt(pl.km);
    const c = px(scale, m.x, m.y);
    const marker = { x: c.x - radius - 2, y: c.y - radius - 2, w: 2 * radius + 4, h: 2 * radius + 4 };
    if (!text) return [marker];
    const w = textWidth(text, wfs, 400) + 4;
    const h = wfs + 6;
    const gap = radius + 5;
    const box =
      pos === "right" ? { x: c.x + gap, y: c.y - h / 2, w, h } : pos === "left" ? { x: c.x - gap - w, y: c.y - h / 2, w, h } : pos === "bottom" ? { x: c.x - w / 2, y: c.y + gap, w, h } : { x: c.x - w / 2, y: c.y - gap - h, w, h };
    return [marker, box];
  });
  layoutLabels(items, view, fixed);

  // Road between neighbouring groups, with the time gap on it when there is room.
  const gaps = groups.slice(1).map((g, i) => {
    const prev = groups[i];
    const a = items[i + 1];
    const b = items[i];
    const roomy = Math.hypot(a.ax - b.ax, a.ay - b.ay) > (narrow ? 56 : 78);
    const mid = routeAt((g.km + prev.km) / 2);
    return { id: `${prev.id}-${g.id}`, d: pathOf(routeBetween(g.km, prev.km), scale), mid: px(scale, mid.x, mid.y), text: `+${gapText(g.gapToPrev)}`, roomy, color: GROUP_COLOR[g.id][mode] };
  });

  const trail = head && head.km > raced ? pathOf(routeBetween(raced, head.km), scale) : null;
  const spain = px(scale, 249, 477.8);

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      {/* Department and country names. */}
      <g fontFamily="Inter, system-ui, sans-serif" fontSize={narrow ? 10 : 12} fill={MUTED[mode]} letterSpacing="0.06em">
        {DEPARTMENTS.map((d) => {
          const p = px(scale, d.label.x, d.label.y);
          // Only names that fit inside the visible box.
          const half = textWidth(d.name, narrow ? 10 : 12, 400) / 2 + 4;
          if (p.x - half < view.x || p.x + half > view.x + view.w || p.y < view.y + 14 || p.y > view.y + view.h - 4) return null;
          return (
            <text key={d.id} x={p.x} y={p.y} textAnchor="middle" opacity={0.9}>
              {d.name}
            </text>
          );
        })}
        {spain.x - 24 > view.x && spain.y < view.y + view.h - 4 && (
          <text x={spain.x} y={spain.y} textAnchor="middle" opacity={0.75}>
            Spain
          </text>
        )}
      </g>

      {trail && <path d={trail} fill="none" stroke={RACED[mode]} strokeWidth={narrow ? 3 : 4.5} strokeLinecap="round" strokeLinejoin="round" />}

      {gaps.map((c) => (
        <path key={c.id} d={c.d} fill="none" stroke={c.color} strokeOpacity={0.42} strokeWidth={narrow ? 7 : 10} strokeLinecap="round" strokeLinejoin="round" />
      ))}

      {/* Leader lines, then markers (back of the race first, so the head sits on top), then labels. */}
      {items.map((p) => {
        const lx = p.x > p.ax ? p.x : p.x + p.w;
        const ly = p.y + p.h / 2;
        const dx = lx - p.ax;
        const dy = ly - p.ay;
        const d = Math.hypot(dx, dy) || 1;
        return <line key={`l-${p.g.id}`} x1={p.ax + (dx / d) * p.r} y1={p.ay + (dy / d) * p.r} x2={lx} y2={ly} stroke={GROUP_COLOR[p.g.id][mode]} strokeWidth={1.4} opacity={0.9} />;
      })}

      {[...items].reverse().map((p) => {
        const on = p.g.id === selected;
        const color = GROUP_COLOR[p.g.id][mode];
        return (
          <g
            key={p.g.id}
            style={{ transform: `translate(${p.ax.toFixed(1)}px, ${p.ay.toFixed(1)}px)`, transition, pointerEvents: "auto", cursor: "pointer" }}
            onClick={() => onSelect(p.g.id)}
          >
            {on && <circle r={p.r + 5} fill="none" stroke={ink} strokeWidth={2} />}
            <circle r={p.r} fill={color} stroke={surface} strokeWidth={2} />
            {!narrow && p.r >= 10 && (
              <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill={surface} fontFamily="Inter, system-ui, sans-serif">
                {p.g.riders}
              </text>
            )}
          </g>
        );
      })}

      {gaps.map((c) =>
        c.roomy ? (
          <g key={`t-${c.id}`} transform={`translate(${c.mid.x.toFixed(1)} ${c.mid.y.toFixed(1)})`}>
            <rect x={-textWidth(c.text, fs - 1) / 2 - 6} y={-(fs + 6) / 2} width={textWidth(c.text, fs - 1) + 12} height={fs + 6} rx={(fs + 6) / 2} fill={surface} fillOpacity={0.94} stroke={c.color} strokeWidth={1.2} />
            <text y={fs / 2 - 2} textAnchor="middle" fontSize={fs - 1} fontWeight={600} fill={ink} fontFamily="ui-monospace, monospace">
              {c.text}
            </text>
          </g>
        ) : null,
      )}

      {items.map((p) => {
        const on = p.g.id === selected;
        const color = GROUP_COLOR[p.g.id][mode];
        return (
          <g key={`b-${p.g.id}`} style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`, transition, pointerEvents: "auto", cursor: "pointer" }} onClick={() => onSelect(p.g.id)}>
            <rect width={p.w} height={p.h} rx={p.h / 2} fill={surface} fillOpacity={0.95} stroke={color} strokeWidth={on ? 2 : 1.2} />
            <circle cx={11} cy={p.h / 2} r={4} fill={color} />
            <text x={20} y={p.h / 2 + fs * 0.36} fontSize={fs} fontWeight={on ? 700 : 600} fill={ink} fontFamily="Inter, system-ui, sans-serif">
              {p.text}
              {p.sub && (
                <tspan dx={8} fontWeight={500} fontSize={fs - 1} fill={MUTED[mode]}>
                  {p.sub}
                </tspan>
              )}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* Race situation: every group in order, with the gaps between them. Doubles as the keyboard way to pick a group. */

export function RaceStrip({ groups, selected, onSelect, mode }: { groups: GroupNow[]; selected: GroupId; onSelect: (id: GroupId) => void; mode: ChartMode }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2" aria-label="Race situation, head of the race first">
      {groups.map((g, i) => (
        <li key={g.id} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-muted" aria-label={`${gapText(g.gapToPrev)} behind`}>
              +{gapText(g.gapToPrev)}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelect(g.id)}
            aria-pressed={g.id === selected}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium text-ink transition",
              g.id === selected ? "border-ink/60 bg-surface2" : "border-line bg-surface hover:border-line-strong",
            )}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: GROUP_COLOR[g.id][mode] }} aria-hidden="true" />
            {g.name}
            <span className="tabular-nums text-muted">{g.riders}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/* Legend, in HTML so it reads well at any size. */

function Swatch({ children, label }: { children: ReactNode; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5 text-xs text-muted">
      {children}
      {label}
    </li>
  );
}

function Shape({ kind, mode }: { kind: Place["kind"]; mode: ChartMode }) {
  const ink = INK[mode];
  const s = { width: 14, height: 14, viewBox: "-7 -7 14 14", "aria-hidden": true } as const;
  if (kind === "climb") return <svg {...s}><path d="M0,-5.5 L5.5,4.5 L-5.5,4.5 Z" fill={ink} /></svg>;
  if (kind === "sprint") return <svg {...s}><path d="M0,-5.5 L5.5,0 L0,5.5 L-5.5,0 Z" fill={mode === "dark" ? "#3dd68c" : "#1fae6a"} /></svg>;
  if (kind === "feed") return <svg {...s}><circle r={4.2} fill="none" stroke={RACED[mode]} strokeWidth={2.4} /></svg>;
  if (kind === "finish") return <svg {...s}><circle r={4.5} fill={ink} stroke={RACED[mode]} strokeWidth={2} /></svg>;
  return <svg {...s}><circle r={4.5} fill={ink} /></svg>;
}

export function MapLegend({ mode }: { mode: ChartMode }) {
  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
      <div className="min-w-0">
        <p className={LABEL}>Departments</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          <Swatch label="Raced">
            <span className="size-3 rounded-sm border border-line" style={{ backgroundColor: DEPT_COLOR.done[mode] }} aria-hidden="true" />
          </Swatch>
          <Swatch label="Head of the race">
            <span className="size-3 rounded-sm border border-line" style={{ backgroundColor: DEPT_COLOR.current[mode] }} aria-hidden="true" />
          </Swatch>
          <Swatch label="Still to come">
            <span className="size-3 rounded-sm border border-line" style={{ backgroundColor: DEPT_COLOR.next[mode] }} aria-hidden="true" />
          </Swatch>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Route</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          <Swatch label="Raced">
            <svg width="22" height="8" aria-hidden="true">
              <line x1="1" y1="4" x2="21" y2="4" stroke={RACED[mode]} strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </Swatch>
          <Swatch label="Still to come">
            <svg width="22" height="8" aria-hidden="true">
              <line x1="1" y1="4" x2="21" y2="4" stroke={TO_COME[mode]} strokeOpacity="0.75" strokeWidth="2.5" />
            </svg>
          </Swatch>
          <Swatch label="Climb">
            <Shape kind="climb" mode={mode} />
          </Swatch>
          <Swatch label="Sprint">
            <Shape kind="sprint" mode={mode} />
          </Swatch>
          <Swatch label="Feed zone">
            <Shape kind="feed" mode={mode} />
          </Swatch>
          <Swatch label="Finish">
            <Shape kind="finish" mode={mode} />
          </Swatch>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Rider groups</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {(Object.keys(GROUP_NAME) as GroupId[]).map((id) => (
            <Swatch key={id} label={GROUP_NAME[id]}>
              <span className="size-3 rounded-full" style={{ backgroundColor: GROUP_COLOR[id][mode] }} aria-hidden="true" />
            </Swatch>
          ))}
          <Swatch label="Size is riders">
            <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true">
              <circle cx="4" cy="6" r="2.5" fill="none" stroke="currentColor" />
              <circle cx="15" cy="6" r="5" fill="none" stroke="currentColor" />
            </svg>
          </Swatch>
        </ul>
      </div>
    </div>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className="mt-0.5 truncate text-xl font-light tabular-nums leading-tight tracking-tight text-ink">
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/** Riders of one group, by team, each team with its colour. */
export function RiderList({ riders, label }: { riders: Rider[]; label: string }) {
  const byTeam = new Map<number, Rider[]>();
  for (const r of riders) byTeam.set(r.team, [...(byTeam.get(r.team) ?? []), r]);
  const teams = [...byTeam.entries()].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]);
  return (
    <div className="max-h-[300px] overflow-y-auto pr-1" tabIndex={0} role="region" aria-label={label}>
      <ul className="space-y-2.5">
        {teams.map(([team, list]) => (
          <li key={team}>
            <p className="flex items-center gap-2 text-xs font-medium text-ink">
              <span className="h-3 w-4 shrink-0 rounded-sm border border-line" style={{ backgroundColor: TEAMS[team].color }} aria-hidden="true" />
              {TEAMS[team].name}
              <span className="text-dim">{list.length}</span>
            </p>
            <ul className="mt-1 grid grid-cols-1 gap-x-4 pl-6 text-xs text-muted sm:grid-cols-2">
              {list.map((r) => (
                <li key={r.id} className="truncate">
                  {r.name}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Race radio: what happened, newest first. Icon and word for each item, never colour alone. */

const RADIO_WORD: Record<RadioItem["status"], string> = { normal: "Update", watch: "Move", critical: "Decisive" };

export function RaceRadio({ items, clockOf }: { items: RadioItem[]; clockOf: (t: number) => string }) {
  return (
    <ol className="space-y-2" aria-label="Race radio, newest first">
      {items.map((a) => (
        <li key={a.id} className="rounded-lg bg-surface2/60 px-3 py-2">
          <span className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              <StatusIcon status={a.status} className="size-3" />
              {RADIO_WORD[a.status]}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-dim">{clockOf(a.t)}</span>
          </span>
          <span className="mt-1 block text-sm font-medium text-ink">{a.title}</span>
          <span className="mt-0.5 block text-xs leading-5 text-muted">{a.detail}</span>
        </li>
      ))}
    </ol>
  );
}

;
