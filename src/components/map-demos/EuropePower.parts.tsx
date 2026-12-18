"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { ChartMode } from "@/lib/skins";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { FusionRender } from "@/components/FusionRender";
import { MAP_REDRAW_GAP, STATUS_LABEL, StatusIcon, statusText, useChartsReady, useReducedMotion, type MapInstance, type MapScale } from "@/components/dashboards/kit";
import { BASE_H, BASE_W, MAP_ALIAS, MAP_TYPE, project, WINDOW_NARROW, WINDOW_WIDE, type MapWindow, type Point } from "./EuropePower.geo";
import { clockLabel, type Frame, type GridEvent } from "./EuropePower.sim";
import { codeFromEntity, codeFromMarker, mapSource, palette, SCALES, type Layer } from "./EuropePower.charts";

const MAP_PACKS: Pack[] = ["maps"];

export interface MapView {
  frame: Frame;
  layer: Layer;
  mode: ChartMode;
  selected: string | null;
  lead: number | null;
  /** Fractional hour, so the weather front and the sunset line glide between hourly frames. */
  t: number;
  storm: number | null;
  reversed: Set<number>;
}

function fitWindow(width: number, narrow: boolean): { win: MapWindow; k: number; width: number; height: number; left: number; top: number } {
  const win = narrow ? WINDOW_NARROW : WINDOW_WIDE;
  const maxH = narrow ? 2000 : width >= 1000 ? 790 : 700;
  const k = Math.max(0.4, Math.floor(Math.min(width / BASE_W, maxH / win.h) * 100) / 100);
  const height = Math.round(win.h * k);
  const left = Math.round((width - BASE_W * k) / 2);
  const top = Math.round(-win.y0 * k);
  return { win, k, width, height, left, top };
}

/**
 * The FusionMaps Europe map. It mounts once, cropped to a window on Europe, and every change
 * after that (a new hour, a layer, the theme, a selection) goes in through setJSONData.
 */
export const PowerMap = memo(function PowerMap({ view, narrow, onSelect }: { view: MapView; narrow: boolean; onSelect: (code: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(MAP_PACKS, MAP_ALIAS);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = width > 0 ? fitWindow(width, narrow) : null;
  const label = `Map of Europe coloured by ${SCALES[view.layer].label.toLowerCase()}, with an icon for each country's largest power source and arrows for power flowing between countries`;

  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-xl" style={{ height: fit?.height ?? (narrow ? 330 : 640) }} role="group" aria-label={label}>
      {ready && fit ? <MountedMap view={view} narrow={narrow} fit={fit} onSelect={onSelect} /> : <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
});

function MountedMap({ view, narrow, fit, onSelect }: { view: MapView; narrow: boolean; fit: ReturnType<typeof fitWindow>; onSelect: (code: string | null) => void }) {
  const { k, left, top } = fit;
  // The forecast note sits in the top-left corner, over the North Atlantic; the legend takes the top-right.
  const corner = { x: 12, y: -top };
  const input = { frame: view.frame, layer: view.layer, mode: view.mode, selected: view.selected, lead: view.lead, s: k, narrow, corner, reversed: view.reversed };
  const key = `${view.frame.h}|${view.frame.lead}|${view.layer}|${view.mode}|${view.selected}|${narrow}|${k}|${left}|${top}|${[...view.reversed].join(",")}`;

  const [dataSource] = useState(() => mapSource(input));
  const chartRef = useRef<MapInstance | null>(null);
  const shown = useRef(key);
  const busy = useRef<number | null>(null);
  const pending = useRef<{ key: string; build: () => object } | null>(null);
  const [scale, setScale] = useState<MapScale | null>(null);
  const latest = useRef({ onSelect, frame: view.frame });
  useEffect(() => {
    latest.current = { onSelect, frame: view.frame };
  });

  const hovering = useRef<number | null>(null);
  const lastStart = useRef(0);
  const gapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const push = useRef((next: { key: string; build: () => object }) => {
    const chart = chartRef.current;
    const now = performance.now();
    // setJSONData closes an open tooltip, so a redraw waits (up to ten seconds) while the pointer rests on a country, icon or flow.
    if (!chart || chart.disposed || (busy.current !== null && now - busy.current < 1500) || (hovering.current !== null && now - hovering.current < 10000)) {
      pending.current = next;
      return;
    }
    // A full redraw repaints every country: at most one every MAP_REDRAW_GAP ms, the newest frame winning, so fast play never floods the main thread.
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
  // Held redraws go out a moment after the pointer moves off, once FusionCharts has closed its tooltip.
  const release = useRef(() => {
    hovering.current = null;
    setTimeout(() => {
      const next = pending.current;
      if (hovering.current === null && next && next.key !== shown.current) push.current(next);
    }, 200);
  });

  const events = useMemo(() => {
    const read = (chart: MapInstance) => {
      const sp = chart.apiInstance?.config?.scalingParams;
      if (!sp || !Number.isFinite(sp.sFactor) || sp.sFactor <= 0) return;
      setScale((prev) => (prev && prev.s === sp.sFactor && prev.tx === sp.translateX && prev.ty === sp.translateY ? prev : { s: sp.sFactor, tx: sp.translateX, ty: sp.translateY }));
    };
    const over = () => {
      hovering.current = performance.now();
    };
    const out = () => release.current();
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
        const code = codeFromEntity(String((args as { id?: string } | undefined)?.id ?? ""));
        if (code) latest.current.onSelect(code);
      },
      markerClick: (_e: unknown, args?: unknown) => {
        const code = codeFromMarker(String((args as { id?: string } | undefined)?.id ?? ""), latest.current.frame);
        if (code) latest.current.onSelect(code);
      },
      connectorClick: (_e: unknown, args?: unknown) => {
        const from = String((args as { fromMarkerId?: string } | undefined)?.fromMarkerId ?? "").toUpperCase();
        if (from) latest.current.onSelect(from);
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

  const reduced = useReducedMotion();
  return (
    <>
      <div
        className="absolute"
        style={{ left, top, width: BASE_W * k, height: BASE_H * k }}
        onPointerLeave={(e) => {
          // A pointer that leaves in one jump can strand the tooltip; hide it the way FusionCharts does.
          e.currentTarget.querySelectorAll<HTMLElement>(".fc__tooltip").forEach((tip) => (tip.style.visibility = "hidden"));
          release.current();
        }}
      >
        <FusionRender packs={MAP_PACKS} map={MAP_ALIAS} type={MAP_TYPE} width={BASE_W * k} height={BASE_H * k} dataFormat="json" dataSource={dataSource} events={events} />
      </div>
      {view.lead !== null && <Hatch mode={view.mode} />}
      {scale && <WeatherOverlay scale={scale} left={left} top={top} t={view.t} storm={view.storm} mode={view.mode} narrow={narrow} reduced={reduced} />}
    </>
  );
}

/** Diagonal stripes in the panel colour: invisible over the sea, they hatch every country while the map shows a forecast. */
function Hatch({ mode }: { mode: ChartMode }) {
  const p = palette(mode);
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id="power-grid-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke={p.surface} strokeWidth="2.2" strokeOpacity={mode === "dark" ? 0.55 : 0.6} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#power-grid-hatch)" />
    </svg>
  );
}

const RAD = Math.PI / 180;
const DECLINATION = -23.35 * RAD;

/** Where the sun sets (or rises) at a given latitude, as a longitude, for an hour in CET. */
function terminatorLon(lat: number, h: number, rising: boolean): number | null {
  const x = -Math.tan(lat * RAD) * Math.tan(DECLINATION);
  if (x <= -1 || x >= 1) return null;
  const ha = Math.acos(x) / RAD / 15;
  const utc = (((h % 24) + 24) % 24) - 1;
  return 15 * ((rising ? 12 - ha : 12 + ha) - utc);
}

function linePath(points: Point[]): string {
  return points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
}

/**
 * Two annotations placed by latitude and longitude: the weather front that brings the wind,
 * and the line where the sun is setting or rising. Drawn in the map's own base units.
 */
function WeatherOverlay({ scale, left, top, t, storm, mode, narrow, reduced }: { scale: MapScale; left: number; top: number; t: number; storm: number | null; mode: ChartMode; narrow: boolean; reduced: boolean }) {
  const p = palette(mode);
  const s = scale.s;
  const px = (n: number) => n / s;

  // The storm builds over a country at longitude L from about (L + 8) / 7 + 1 hours after it starts; the front sits mid-way through that build-up.
  let front: { path: string; ticks: { x: number; y: number; deg: number }[]; label: Point; fade: number } | null = null;
  if (storm !== null) {
    const age = t - storm - 3;
    const lon = 7 * age - 8;
    const fade = Math.min(1, Math.max(0, (age + 1.5) / 1.5)) * Math.min(1, Math.max(0, (16 - age) / 4));
    if (fade > 0 && lon < 40) {
      // A cold front: a gentle arc running south-west from the north, bowing ahead in the middle.
      const lats: number[] = [];
      for (let lat = 63; lat >= 46.5; lat -= 1.1) lats.push(lat);
      const pts = lats.map((lat) => project(lat, lon + (lat - 52) * 0.5 + 1.6 * Math.exp(-(((lat - 55) / 4) ** 2))));
      const ticks: { x: number; y: number; deg: number }[] = [];
      for (let i = 1; i < pts.length - 1; i += 2) {
        const a = pts[i - 1];
        const b = pts[i + 1];
        ticks.push({ x: pts[i].x, y: pts[i].y, deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI });
      }
      // The label sits west of the line a little way down, clear of the legend in the top-right corner.
      front = { path: linePath(pts), ticks, label: pts[4], fade };
    }
  }

  const sunLines: { path: string; label: Point; word: string }[] = [];
  for (const rising of [false, true]) {
    const pts: Point[] = [];
    for (let lat = 35; lat <= 64; lat += 1.5) {
      const lon = terminatorLon(lat, t, rising);
      if (lon === null) continue;
      pts.push(project(lat, lon));
    }
    const lons = pts.length ? terminatorLon(50, t, rising) : null;
    if (lons !== null && lons > -14 && lons < 36 && pts.length > 2) sunLines.push({ path: linePath(pts), label: pts[pts.length - 1], word: rising ? "Sunrise" : "Sunset" });
  }

  if (!front && sunLines.length === 0) return null;
  const fs = narrow ? 10 : 11;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
      <g transform={`translate(${left + scale.tx} ${top + scale.ty}) scale(${s})`}>
        {sunLines.map((l) => (
          <g key={l.word}>
            <path d={l.path} fill="none" stroke={p.sun} strokeWidth={px(1.6)} strokeDasharray={`${px(2)} ${px(4)}`} strokeLinecap="round" opacity={0.85} />
            <text x={l.label.x + px(6)} y={l.label.y - px(4)} fontSize={px(fs)} fill={p.sun} fontWeight={600} stroke={p.surface} strokeWidth={px(3)} paintOrder="stroke">
              {l.word}
            </text>
          </g>
        ))}
        {front && (
          <g opacity={front.fade}>
            <path d={front.path} fill="none" stroke={p.front} strokeWidth={px(10)} strokeOpacity={0.14} strokeLinecap="round" strokeLinejoin="round" />
            <path d={front.path} fill="none" stroke={p.front} strokeWidth={px(2.6)} strokeLinecap="round" strokeLinejoin="round" />
            {front.ticks.map((tk, i) => (
              <path key={i} d={`M${-px(5.5)} 0L0 ${px(8)}L${px(5.5)} 0Z`} transform={`translate(${tk.x} ${tk.y}) rotate(${tk.deg + 180})`} fill={p.front} />
            ))}
            <text x={front.label.x - px(10)} y={front.label.y + px(4)} textAnchor="end" fontSize={px(fs)} fill={p.front} fontWeight={600} stroke={p.surface} strokeWidth={px(3)} paintOrder="stroke" className={reduced ? undefined : "dash-blink"} style={reduced ? undefined : { animationDuration: "2.4s" }}>
              Wind front
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}

/** The colour key, drawn in HTML: FusionMaps gradient legends log negative-width rects. */
export function MapLegend({ layer, selected, forecast, turned, mode, className }: { layer: Layer; selected: string | null; forecast: boolean; turned: boolean; mode: ChartMode; className?: string }) {
  const scale = SCALES[layer];
  const p = palette(mode);
  const span = scale.max - scale.min;
  const gradient = scale.stops.map(([v, c]) => `${c} ${(((v - scale.min) / span) * 100).toFixed(1)}%`).join(", ");
  const ticks = layer === "carbon" ? [0, 200, 400, 600, 900] : layer === "renewables" ? [0, 25, 50, 75, 100] : [0, 50, 100, 150, 200];
  return (
    <div className={cn("rounded-lg border border-line bg-surface/90 px-3 py-2 text-[11px] text-muted backdrop-blur", className)}>
      <p className="font-medium text-ink">
        {scale.label}, {scale.unit}
      </p>
      <div className="mt-1.5 h-2 w-full min-w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${gradient})` }} aria-hidden="true" />
      <div className="mt-0.5 flex justify-between font-mono tabular-nums text-dim" aria-hidden="true">
        {ticks.map((v) => (
          <span key={v}>{layer === "price" && v === 200 ? "200+" : v}</span>
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {selected ? (
          <>
            <LineKey color={p.exportC} label="Exports" />
            <LineKey color={p.importC} label="Imports" />
          </>
        ) : (
          <LineKey color={p.neutral} label="Flow, wider is more MW" />
        )}
        {turned && <LineKey color={p.turned} label="Reversed in the last 3 h" />}
        {forecast && <LineKey color={p.ink} label="Forecast" dashed />}
      </ul>
    </div>
  );
}

function LineKey({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <svg width="22" height="8" viewBox="0 0 22 8" className="shrink-0" aria-hidden="true">
        <line x1="1" y1="4" x2="15" y2="4" stroke={color} strokeWidth="2.4" strokeDasharray={dashed ? "3 2" : undefined} strokeLinecap="round" />
        <path d="M14 1L20 4L14 7Z" fill={color} />
      </svg>
      {label}
    </li>
  );
}

/** Grid events, newest first. Each carries its status icon and word. */
export function EventList({ events, onSelect, className }: { events: GridEvent[]; onSelect: (code: string) => void; className?: string }) {
  if (events.length === 0)
    return (
      <p className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">
        <StatusIcon status="normal" /> A quiet day on the grid so far
      </p>
    );
  return (
    <ol className={cn("grid gap-2", className)} aria-label="Grid events, newest first">
      {events.map((e) => {
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em]", statusText(e.level))}>
                <StatusIcon status={e.level} className="size-3" />
                {STATUS_LABEL[e.level]}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-dim">{clockLabel(e.h)}</span>
            </span>
            <span className="mt-1 block text-sm font-medium text-ink">{e.title}</span>
            <span className="mt-0.5 block text-xs leading-5 text-muted">{e.detail}</span>
          </>
        );
        const frame = cn(
          "block w-full rounded-lg border-l-2 bg-surface2/60 px-3 py-2 text-left",
          e.level === "critical" ? "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]" : e.level === "watch" ? "border-[#e08e0b] [[data-theme=dark]_&]:border-[#f5a623]" : "border-[#1fae6a] [[data-theme=dark]_&]:border-[#3dd68c]",
        );
        return (
          <li key={e.id}>
            {e.code ? (
              <button type="button" onClick={() => onSelect(e.code!)} className={cn(frame, "transition hover:bg-surface2")}>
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

/** A labelled number in the country panel. */
export function Metric({ label, value, unit, className }: { label: string; value: string; unit?: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-dim">{label}</p>
      <p className="mt-0.5 truncate text-xl font-light tabular-nums tracking-tight text-ink">
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}
