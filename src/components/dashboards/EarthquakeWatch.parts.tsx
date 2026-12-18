"use client";

import { memo, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { Badge, fmtInt, StatusDot, TONE_DOT, TONE_SOFT, TONE_TEXT, type MapScale, type Tone } from "@/components/dashboards/kit";
import { distanceKm, kmPerUnit, SITE_TYPES, STATIONS, type Point } from "@/components/dashboards/EarthquakeWatch.geo";
import {
  ago,
  clock,
  feltNow,
  level,
  mmiAt,
  P_WAVE_KMS,
  ringKm,
  roman,
  S_WAVE_KMS,
  shakingWord,
  STATION_POINTS,
  type LogEntry,
  type Quake,
  type Sequence,
  type Site,
  type Status,
} from "@/components/dashboards/EarthquakeWatch.sim";
import {
  AGE_CLASSES,
  bubbleRadius,
  DEPTH_CLASSES,
  INK,
  mmiColor,
  STATION_COLORS,
  statusText,
  SURFACE,
  type ColourBy,
} from "@/components/dashboards/EarthquakeWatch.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

export function magTone(mag: number): Tone | null {
  if (mag >= 5.5) return "bad";
  if (mag >= 4) return "warn";
  if (mag >= 2.5) return "info";
  return null;
}

function MagBox({ mag, className }: { mag: number; className?: string }) {
  const tone = magTone(mag);
  return (
    <span
      className={cn(
        "inline-flex h-9 w-12 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-semibold tabular-nums",
        tone ? cn(TONE_SOFT[tone], TONE_TEXT[tone]) : "bg-surface2 text-muted",
        className,
      )}
    >
      {mag.toFixed(1)}
    </span>
  );
}

function ShakeChip({ mmi, compact = false }: { mmi: number; compact?: boolean }) {
  const lv = level(mmi);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
      <span
        className="inline-block size-2.5 shrink-0 rounded-[3px] border border-line-strong"
        style={{ backgroundColor: lv >= 3 ? mmiColor(lv) : "transparent" }}
        aria-hidden="true"
      />
      <span className="font-mono font-semibold tabular-nums text-ink">{roman(mmi)}</span>
      <span className={compact ? "sr-only sm:not-sr-only sm:text-muted" : "text-muted"}>{shakingWord(mmi)}</span>
    </span>
  );
}

/* Event list. */

export type Filter = "all" | "m25" | "felt";

export const EventList = memo(function EventList({
  quakes,
  t,
  selected,
  focusId,
  filter,
  onSelect,
}: {
  quakes: Quake[];
  t: number;
  selected: number | null;
  focusId: number | null;
  filter: Filter;
  onSelect: (id: number) => void;
}) {
  const rows: Quake[] = [];
  for (let i = quakes.length - 1; i >= 0 && rows.length < 60; i--) {
    const q = quakes[i];
    if (filter === "m25" && q.mag < 2.5) continue;
    if (filter === "felt" && feltNow(q, t) === 0) continue;
    rows.push(q);
  }
  if (!rows.length) {
    return (
      <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
        No events match this filter
      </div>
    );
  }
  return (
    <ol aria-label="Recent earthquakes, newest first" className="-mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {rows.map((q) => {
        const felt = feltNow(q, t);
        const active = q.id === selected || (selected === null && q.id === focusId);
        return (
          <li key={q.id}>
            <button
              type="button"
              onClick={() => onSelect(q.id)}
              aria-pressed={q.id === selected}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-surface2",
                active && "bg-surface2 ring-1 ring-line-strong",
              )}
            >
              <MagBox mag={q.mag} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-ink">{q.zone}</span>
                  {q.kind === "main" && <Badge tone="bad">Main shock</Badge>}
                </span>
                <span className="block truncate text-xs text-muted">
                  {q.kind === "after" ? "Aftershock in " : ""}
                  {q.county} County, {q.depth.toFixed(1)} km deep
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-mono text-xs tabular-nums text-ink">{ago(t - q.t)}</span>
                <span className="block text-xs text-muted">{felt ? `${fmtInt(felt)} felt` : clock(q.t).slice(0, 5)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
});

/* Critical sites. */

const STATUS_RANK: Record<Status, number> = { damage: 0, inspect: 1, enroute: 2, inspecting: 3, cleared: 4, normal: 5 };

function statusTone(site: Site): Tone | null {
  switch (site.status) {
    case "inspect":
      return level(site.mmi) >= 7 ? "bad" : "warn";
    case "enroute":
    case "inspecting":
      return "info";
    case "cleared":
      return "ok";
    case "damage":
      return "bad";
    default:
      return null;
  }
}

function TypeGlyph({ type }: { type: Site["type"] }) {
  const paths: Record<Site["type"], ReactNode> = {
    hospital: <path d="M6.5 2.5h3v4h4v3h-4v4h-3v-4h-4v-3h4z" />,
    power: <path d="M9 1.5 3.5 9h4l-1 5.5L12.5 7h-4z" />,
    dam: <path d="M2 3h3l1.5 10H2zM7.5 8c1.5-1 3-1 4.5 0s2 1 2.5.5V13h-7z" />,
    bridge: <path d="M1.5 6.5h13v1.6h-1.2V13h-1.6V8.1H4.3V13H2.7V8.1H1.5zM3 6.5C5 3.8 11 3.8 13 6.5" />,
    rail: <path d="M5 1.5h6a2 2 0 0 1 2 2V10a2 2 0 0 1-2 2l1.5 2.5h-1.8L9.2 12H6.8l-1.5 2.5H3.5L5 12a2 2 0 0 1-2-2V3.5a2 2 0 0 1 2-2Zm0 2v3h6v-3zm.8 5a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm4.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z" />,
  };
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface2 text-muted" aria-hidden="true">
      <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" stroke="none">
        {paths[type]}
      </svg>
    </span>
  );
}

function statusDetail(site: Site, t: number): string {
  if (site.status === "enroute" || site.status === "inspecting") return `${statusText(site.status)}, ${Math.max(0, Math.ceil(site.until - t))} s`;
  if (site.status === "cleared" && site.since !== 0) return `Cleared at ${clock(site.since).slice(0, 5)}`;
  return statusText(site.status);
}

export function SiteBoard({ sites, t, focus, onDispatch }: { sites: Site[]; t: number; focus: Quake | null; onDispatch: (id: string) => void }) {
  const rows = sites
    .map((site) => ({ site, mmi: focus ? mmiAt(focus, site) : 1, km: focus ? distanceKm(focus, site) : null }))
    .sort((a, b) => STATUS_RANK[a.site.status] - STATUS_RANK[b.site.status] || b.mmi - a.mmi);
  return (
    <div className="min-w-0">
      <div className={cn("hidden gap-3 border-b border-line px-2 pb-2 md:grid md:grid-cols-[minmax(0,1fr)_128px_60px_184px_92px]", LABEL)} aria-hidden="true">
        <span>Site</span>
        <span>Shaking</span>
        <span>Distance</span>
        <span>Status</span>
        <span className="text-right">Action</span>
      </div>
      <ul aria-label="Critical sites" className="divide-y divide-line">
        {rows.map(({ site, mmi, km }) => {
          const tone = statusTone(site);
          return (
            <li
              key={site.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-2 py-2 md:grid-cols-[minmax(0,1fr)_128px_60px_184px_92px]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <TypeGlyph type={site.type} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{site.name}</p>
                  <p className="truncate text-xs text-muted">{SITE_TYPES[site.type].label}</p>
                </div>
              </div>
              <div className="justify-self-end md:justify-self-start">
                <span className="sr-only">Shaking from the selected quake </span>
                <ShakeChip mmi={mmi} compact />
              </div>
              <p className="hidden font-mono text-xs tabular-nums text-muted md:block">{km === null ? "" : `${fmtInt(km)} km`}</p>
              <p className={cn("flex min-w-0 items-center gap-2 text-xs", tone ? TONE_TEXT[tone] : "text-muted")}>
                {tone ? <StatusDot tone={tone} pulse={site.status === "inspect" || site.status === "damage"} /> : <span className="size-2 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />}
                <span className="truncate">{statusDetail(site, t)}</span>
              </p>
              <div className="justify-self-end">
                {site.status === "inspect" ? (
                  <button
                    type="button"
                    onClick={() => onDispatch(site.id)}
                    className="inline-flex h-8 items-center rounded-lg bg-brand px-3 text-xs font-medium text-white transition hover:bg-brand2"
                    aria-label={`Send crew to ${site.name}`}
                  >
                    Send crew
                  </button>
                ) : (
                  <span className="text-xs text-dim">{site.status === "damage" ? "Site closed" : ""}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* Duty log. */

export const DutyLog = memo(function DutyLog({ log }: { log: LogEntry[] }) {
  return (
    <ol
      aria-label="Duty log, newest first"
      tabIndex={0}
      className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {log.map((e) => (
        <li key={e.id} className="flex items-start gap-2.5 rounded-md px-1 py-1">
          <span className="mt-0.5 font-mono text-[11px] tabular-nums text-dim">{clock(e.t).slice(0, 5)}</span>
          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", e.tone ? TONE_DOT[e.tone] : "bg-line-strong")} aria-hidden="true" />
          <span className={cn("min-w-0 text-xs leading-5", e.tone === "bad" ? TONE_TEXT.bad : "text-ink")}>{e.text}</span>
        </li>
      ))}
    </ol>
  );
});

/* Map legend. */

export function MapLegend({ by, mode, narrow }: { by: ColourBy; mode: ChartMode; narrow: boolean }) {
  const classes = by === "age" ? AGE_CLASSES : DEPTH_CLASSES;
  return (
    <div className="grid grid-cols-2 content-start gap-4 text-xs text-muted xl:grid-cols-1">
      <div className="col-span-2 xl:col-span-1">
        <p className={LABEL}>Shaking intensity</p>
        <div className="mt-2 flex gap-0.5" aria-hidden="true">
          {[3, 4, 5, 6, 7, 8, 9].map((lv) => (
            <span key={lv} className="flex-1">
              <span className="block h-2.5 rounded-sm" style={{ backgroundColor: mmiColor(lv) }} />
              <span className="mt-1 block text-center font-mono text-[10px] text-muted">{lv % 2 ? roman(lv) : "\u00a0"}</span>
            </span>
          ))}
        </div>
        <p className="mt-1 flex justify-between text-[11px] text-dim">
          <span>Weak</span>
          <span>Violent</span>
        </p>
        <p className="sr-only">Counties and rings are coloured by estimated shaking, from weak at level three to violent at level nine</p>
      </div>
      <div>
        <p className={LABEL}>{by === "age" ? "Quake age" : "Quake depth"}</p>
        <ul className="mt-2 space-y-1.5">
          {classes.map((c) => (
            <li key={c.label} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color[mode] }} aria-hidden="true" />
              {c.label}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className={LABEL}>Magnitude</p>
        <ul className="mt-2 flex items-end gap-3">
          {[2, 4, 6].map((m) => {
            const r = bubbleRadius(m, narrow);
            return (
              <li key={m} className="flex flex-col items-center gap-1">
                <span className="rounded-full border border-line-strong" style={{ width: r * 2, height: r * 2 }} aria-hidden="true" />
                <span className="font-mono text-[10px]">M{m}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <p className={LABEL}>Symbols</p>
        <ul className="mt-2 space-y-1.5">
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true">
              <path d="M6 0.8 11.2 6 6 11.2 0.8 6Z" fill={INK[mode]} fillOpacity="0.75" />
            </svg>
            Critical site, coloured by status
          </li>
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true">
              <path d="M6 1 11 10.5H1Z" fill={STATION_COLORS[mode][0]} stroke={INK[mode]} strokeWidth="0.8" />
            </svg>
            Seismic station
          </li>
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true">
              <circle cx="6" cy="6" r="4.5" fill="none" stroke={INK[mode]} strokeWidth="1.2" strokeDasharray="2 1.5" />
            </svg>
            Shaking ring
          </li>
        </ul>
      </div>
    </div>
  );
}

/* Overlay drawn over the FusionMaps canvas in map base units. */

const RING_LEVELS = [8, 7, 6, 5, 4];

export function MapOverlay({
  scale,
  focus,
  t,
  sequence,
  mode,
  narrow,
}: {
  scale: MapScale | null;
  focus: Quake | null;
  t: number;
  sequence: Sequence | null;
  mode: ChartMode;
  narrow: boolean;
}) {
  if (!scale || !focus) return null;
  const k = kmPerUnit(focus.y);
  const el = Math.max(0, t - focus.t);
  const front = el * S_WAVE_KMS;
  const rings = focus.mag >= 3.5 ? RING_LEVELS.map((lv) => ({ lv, km: ringKm(focus.mag, focus.depth, lv) })).filter((r) => r.km >= 2) : [];
  const reach = rings.length ? rings[rings.length - 1].km : 40;
  const spreading = front < reach + 20;
  const px = (n: number) => n / scale.s;
  const ink = INK[mode];
  const halo = SURFACE[mode];
  const rupture = sequence && sequence.mainId === focus.id ? sequence.rupture : null;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
      <g transform={`translate(${scale.tx} ${scale.ty}) scale(${scale.s})`}>
        {rings.map(({ lv, km }) => {
          if (spreading && front < km) return null;
          const r = km / k;
          const color = mmiColor(lv);
          return (
            <g key={lv}>
              <circle cx={focus.x} cy={focus.y} r={r} fill={color} fillOpacity={0.07} stroke={color} strokeWidth={1.4} strokeOpacity={0.95} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
              {r * scale.s > 16 && !narrow && (
                <text
                  x={focus.x}
                  y={focus.y - r - px(3)}
                  textAnchor="middle"
                  fontSize={px(10)}
                  fontWeight={600}
                  fill={ink}
                  stroke={halo}
                  strokeWidth={px(3)}
                  paintOrder="stroke"
                  fontFamily="ui-monospace, monospace"
                >
                  {roman(lv)}
                </text>
              )}
            </g>
          );
        })}
        {spreading && el > 0 && (
          <>
            <circle cx={focus.x} cy={focus.y} r={(el * P_WAVE_KMS) / k} fill="none" stroke={ink} strokeOpacity={0.18} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <circle cx={focus.x} cy={focus.y} r={front / k} fill="none" stroke={ink} strokeOpacity={0.55} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
          </>
        )}
        {rupture && (
          <polyline
            points={rupture.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={ink}
            strokeWidth={3}
            strokeOpacity={0.85}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {[0, 2, 4].map((delay) => (
          <circle
            key={delay}
            className="dash-ripple"
            style={{ animationDelay: `${delay}s` }}
            cx={focus.x}
            cy={focus.y}
            r={px(narrow ? 22 : 30)}
            fill="none"
            stroke={ink}
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    </svg>
  );
}

/* Seismograph stations. */

export function StationLegend({ focus, t, peaks, mode }: { focus: Quake | null; t: number; peaks: number[]; mode: ChartMode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 sm:grid-cols-4" aria-label="Stations">
      {STATIONS.map((st, i) => {
        const p: Point = STATION_POINTS[i];
        let state = "Quiet";
        let tone: Tone | null = null;
        if (peaks[i] > 0.18) {
          state = "Shaking now";
          tone = "warn";
        }
        if (focus) {
          const el = t - focus.t;
          const ts = Math.hypot(distanceKm(focus, p), focus.depth) / S_WAVE_KMS;
          if (el >= 0 && el < ts && ts - el < 120 && focus.mag >= 2.5) {
            state = `S wave in ${Math.ceil(ts - el)} s`;
            tone = "info";
          }
        }
        const strong = peaks[i] > 0.7;
        return (
          <li key={st.code} className="min-w-0">
            <p className="flex items-center gap-2 text-xs">
              <span className="h-0.5 w-4 shrink-0 rounded-full" style={{ backgroundColor: STATION_COLORS[mode][i] }} aria-hidden="true" />
              <span className="font-mono font-semibold text-ink">{st.code}</span>
              <span className="truncate text-muted">{st.name}</span>
            </p>
            <p className={cn("mt-0.5 pl-6 text-xs", strong ? TONE_TEXT.bad : tone ? TONE_TEXT[tone] : "text-dim")}>
              {strong ? "Very strong signal" : state}
              {focus && <span className="text-dim">{`, ${fmtInt(distanceKm(focus, p))} km`}</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/* A key under a chart, drawn in HTML so it never collides with the chart's own marks. */

export function ChartKey({ items }: { items: { label: string; color: string; kind: "dot" | "bar" | "line" | "dash" }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted" aria-label="Chart key">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-2">
          {it.kind === "dot" && <span className="size-2.5 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />}
          {it.kind === "bar" && <span className="h-2.5 w-2 rounded-[2px]" style={{ backgroundColor: it.color }} aria-hidden="true" />}
          {it.kind === "line" && <span className="w-4 border-t-2" style={{ borderColor: it.color }} aria-hidden="true" />}
          {it.kind === "dash" && <span className="w-4 border-t-2 border-dashed" style={{ borderColor: it.color }} aria-hidden="true" />}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/* Small stat used in the forecast panel. */

export function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone?: Tone | null }) {
  return (
    <div className="min-w-0 rounded-xl bg-surface2 px-2.5 py-2.5 sm:px-3">
      <p className="text-[11px] font-medium leading-tight text-muted">{label}</p>
      <p className={cn("mt-1 text-xl font-light tabular-nums tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>{value}</p>
      <p className="text-[11px] leading-tight text-dim">{note}</p>
    </div>
  );
}

export function percent(p: number): string {
  if (p >= 0.995) return ">99%";
  if (p < 0.01) return "<1%";
  return `${Math.round(p * 100)}%`;
}

export function Glyph({ name, className = "size-3.5" }: { name: "quake" | "reset" | "send"; className?: string }) {
  const d = {
    quake: "M1 8h2.5l1.5-4 2.5 9 2-7 1.5 4 1-2H15",
    reset: "M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3",
    send: "M2 8h10M8.5 4.5 12 8l-3.5 3.5",
  }[name];
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
