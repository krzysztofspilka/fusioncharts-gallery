"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { sameScale, scaleOf, useChartsReady, type MapScale } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { altitude, BASE_H, BASE_W, COUNTRY_BY_ID, latAt, lonAt, MAP_ALIAS, MAP_TYPE, sunAt, WINDOW } from "./FollowTheSun.geo";
import { EXCHANGE_BY_ID } from "./FollowTheSun.markets";
import {
  labelMode,
  mapSource,
  markerItem,
  markerKey,
  nextLine,
  nightPaths,
  PHASE_WORD,
  pulseId,
  pulseLook,
  STATE_COLOR,
  STATE_LABEL,
  sunPoint,
  type MapView,
  type MarkerItem,
} from "./FollowTheSun.charts";
import { HANDOVERS } from "./FollowTheSun.markets";
import { businessState, clockText, countdown, utcOf, weekdayName, type MarketStatus } from "./FollowTheSun.sim";
import { lower, MoveText, PhaseIcon } from "./FollowTheSun.parts";

const PACKS: Pack[] = ["maps"];

type MapInstance = FusionChartInstance & {
  updateMarker?: (id: string, item: Partial<MarkerItem>) => void;
  annotations?: { update: (id: string, attrs: Record<string, string>) => void };
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
};

/** Country states redraw the whole map, so they are held back to one redraw in this many real milliseconds. */
const FULL_EVERY = 1500;

type Hover =
  | { kind: "country"; id: string; x: number; y: number }
  | { kind: "exchange"; id: string; x: number; y: number }
  | { kind: "handover"; from: string; to: string; x: number; y: number };

interface Drawn {
  key: string;
  states: string;
  scale: MapScale | null;
  at: number;
  busy: boolean;
  markers: Map<string, string>;
  texts: Map<string, string>;
  pulses: Map<string, string>;
  night: number;
}

/** The FusionMaps world map. Mounted once; restyled through its instance on every tick. */
export function WorldMap({ view, onPick, label }: { view: Omit<MapView, "scale">; onPick: (id: string) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(PACKS, MAP_ALIAS);
  const [scale, setScale] = useState<MapScale | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const chart = useRef<MapInstance | null>(null);
  const drawn = useRef<Drawn>({ key: "", states: "", scale: null, at: 0, busy: true, markers: new Map(), texts: new Map(), pulses: new Map(), night: -1 });
  const latest = useRef({ view, onPick });
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    latest.current = { view, onPick };
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const k = width / WINDOW.w;
  const chartW = Math.round(BASE_W * k);
  const chartH = Math.round(BASE_H * k);
  const height = Math.round(WINDOW.h * k);

  /** Redraws everything from the current view: country colours, markers, lines and the annotation group. */
  const full = useRef((c: MapInstance) => {
    const v = latest.current.view;
    const sc = scaleOf(c);
    const d = drawn.current;
    const source = mapSource({ ...v, scale: sc });
    d.key = `${v.mode}|${v.narrow}`;
    d.states = v.states;
    d.scale = sc;
    d.at = performance.now();
    d.busy = true;
    d.markers = new Map(source.markers.items.map((m) => [m.id, markerKey(m)]));
    d.texts = new Map();
    d.pulses = new Map();
    const group = source.annotations?.groups[0];
    if (group)
      for (const item of group.items) {
        if (item.id.startsWith("next-")) d.texts.set(item.id, item.text);
        if (item.id.startsWith("pulse-")) d.pulses.set(item.id, `${item.alpha}|${item.thickness}|${item.color}`);
      }
    d.night = Math.floor(v.t / 60_000);
    c.setJSONData(source);
  });

  const events = useMemo<FusionRenderProps["events"]>(() => {
    const settle = (e: { sender: FusionChartInstance }) => {
      const c = e.sender as MapInstance;
      if (c.disposed) return;
      chart.current = c;
      const sc = scaleOf(c);
      setScale((prev) => (sc && !sameScale(prev, sc) ? sc : prev));
      const d = drawn.current;
      d.busy = false;
      if (sc && !sameScale(d.scale, sc)) {
        // First draw, or the map was resized: the annotation group needs the new scale.
        setTimeout(() => {
          if (!c.disposed) full.current(c);
        }, 0);
      }
    };
    const at = () => ({ x: pointer.current.x, y: pointer.current.y });
    const idOf = (args: unknown) => String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
    return {
      renderComplete: settle,
      drawComplete: settle,
      resized: settle,
      entityRollOver: (_e, args) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "");
        if (COUNTRY_BY_ID.has(id)) setHover({ kind: "country", id, ...at() });
      },
      entityRollOut: () => setHover((h) => (h?.kind === "country" ? null : h)),
      entityClick: (_e, args) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "");
        if (COUNTRY_BY_ID.has(id)) setHover({ kind: "country", id, ...at() });
      },
      markerRollOver: (_e, args) => {
        const id = idOf(args);
        if (EXCHANGE_BY_ID.has(id)) setHover({ kind: "exchange", id, ...at() });
      },
      markerRollOut: () => setHover((h) => (h?.kind === "exchange" ? null : h)),
      markerClick: (_e, args) => {
        const id = idOf(args);
        if (EXCHANGE_BY_ID.has(id)) latest.current.onPick(id);
      },
      connectorRollOver: (_e, args) => {
        const a = args as { fromMarkerId?: string; toMarkerId?: string } | undefined;
        const from = String(a?.fromMarkerId ?? "").toLowerCase();
        const to = String(a?.toMarkerId ?? "").toLowerCase();
        if (EXCHANGE_BY_ID.has(from) && EXCHANGE_BY_ID.has(to)) setHover({ kind: "handover", from, to, ...at() });
      },
      connectorRollOut: () => setHover((h) => (h?.kind === "handover" ? null : h)),
      connectorClick: (_e, args) => {
        const to = String((args as { toMarkerId?: string } | undefined)?.toMarkerId ?? "").toLowerCase();
        if (EXCHANGE_BY_ID.has(to)) latest.current.onPick(to);
      },
    };
  }, []);

  // Push the view to the map on every tick: a full redraw when the colours or theme change,
  // otherwise single markers and annotation items through the instance.
  useEffect(() => {
    const c = chart.current;
    const d = drawn.current;
    if (!c || c.disposed || d.busy) return;
    const key = `${view.mode}|${view.narrow}`;
    const sc = scaleOf(c);
    const now = performance.now();
    if (key !== d.key || !sameScale(d.scale, sc) || (view.states !== d.states && now - d.at >= FULL_EVERY)) {
      full.current(c);
      return;
    }
    for (const m of view.markets) {
      const item = markerItem(m, m.ex.id === view.selected, view.mode, view.narrow);
      const mk = markerKey(item);
      if (d.markers.get(item.id) === mk) continue;
      c.updateMarker?.(item.id, { fillcolor: item.fillcolor, fillalpha: item.fillalpha, bordercolor: item.bordercolor, borderthickness: item.borderthickness, borderalpha: item.borderalpha, radius: item.radius });
      d.markers.set(item.id, mk);
    }
    const ann = c.annotations;
    if (!ann || !d.scale) return;
    const minute = Math.floor(view.t / 60_000);
    if (minute !== d.night) {
      d.night = minute;
      nightPaths(view.t).forEach((path, i) => ann.update(`night${i}`, { path }));
      const sun = sunPoint(view.t);
      ann.update("sun", { x: sun.x.toFixed(1), y: sun.y.toFixed(1) });
      ann.update("sun-halo", { x: sun.x.toFixed(1), y: sun.y.toFixed(1) });
    }
    if (labelMode(view.narrow, d.scale) === "full")
      for (const m of view.markets) {
        const id = `next-${m.ex.id}`;
        const text = nextLine(m, view.t, view.seconds);
        if (d.texts.get(id) === text) continue;
        ann.update(id, { text });
        d.texts.set(id, text);
      }
    for (const [from, to] of HANDOVERS) {
      const id = pulseId(from, to);
      const look = pulseLook(view.pulses.get(`${from}-${to}`) ?? 0, view.markets.some((m) => m.ex.id === to && m.selloff), view.mode);
      const pk = `${look.alpha}|${look.thickness}|${look.color}`;
      if (d.pulses.get(id) === pk) continue;
      ann.update(id, { ...look });
      d.pulses.set(id, pk);
    }
  });

  const [initial] = useState(() => mapSource({ ...view, scale: null }));

  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      className="relative w-full overflow-hidden rounded-xl bg-[#eef1f7] [[data-theme=dark]_&]:bg-[#0f1118] [&_g[class$=fts-sun]]:pointer-events-none"
      style={{ height: height || 300 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        if (hover) setHover({ ...hover, x: pointer.current.x, y: pointer.current.y });
      }}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        // On touch screens a tap shows the card, and a tap anywhere else hides it first.
        if (e.pointerType !== "mouse") setHover(null);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setHover(null);
      }}
    >
      {ready && width > 0 && (
        <div
          className="absolute"
          style={{
            left: scale ? -(scale.tx + scale.s * WINDOW.x) : -WINDOW.x * k,
            top: scale ? -(scale.ty + scale.s * WINDOW.y) : -WINDOW.y * k,
            width: chartW,
            height: chartH,
          }}
        >
          <MapCanvas width={chartW} height={chartH} source={initial} events={events} />
        </div>
      )}
      {!ready && <div className="absolute inset-0 animate-pulse bg-surface2" aria-hidden="true" />}
      {hover && scale && <HoverCard hover={hover} view={view} scale={scale} width={width} height={height} />}
    </div>
  );
}

const MapCanvas = memo(function MapCanvas({ width, height, source, events }: { width: number; height: number; source: object; events: FusionRenderProps["events"] }) {
  return <FusionRender packs={PACKS} map={MAP_ALIAS} type={MAP_TYPE} width={String(width)} height={String(height)} dataFormat="json" dataSource={source} events={events} />;
});

/* ---------------------------------------------------------------- hover card */

function daylight(alt: number): string {
  if (alt > 0) return "Sun up here";
  if (alt > -6) return "Twilight here";
  return "Dark here";
}

function HoverCard({ hover, view, scale, width, height }: { hover: Hover; view: Omit<MapView, "scale">; scale: MapScale; width: number; height: number }) {
  const right = hover.x > width / 2;
  const below = hover.y < height * 0.45;
  const style = {
    left: right ? undefined : Math.min(hover.x + 14, width - 16),
    right: right ? Math.max(16, width - hover.x + 14) : undefined,
    top: below ? hover.y + 14 : undefined,
    bottom: below ? undefined : height - hover.y + 14,
  };
  const lat = latAt(hover.y / scale.s + WINDOW.y);
  const lon = lonAt(hover.x / scale.s + WINDOW.x);
  const alt = altitude(sunAt(view.t), lat, lon);
  let body: ReactNode = null;
  if (hover.kind === "country") {
    const [id, name, zone, clock] = COUNTRY_BY_ID.get(hover.id)!;
    const b = businessState(id, zone, view.t);
    const market = view.markets.find((m) => m.ex.country === id);
    body = (
      <>
        <p className="text-sm font-semibold text-ink">{name}</p>
        <p className="mt-1 font-mono text-lg tabular-nums leading-none text-ink">
          {clockText(b.local.minute)}
          <span className="ml-2 font-sans text-xs text-muted">
            {weekdayName(b.local.weekday)}
            {clock ? `, ${clock} time` : ""}
          </span>
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: STATE_COLOR[view.mode][b.state] }} aria-hidden="true" />
          {b.weekend ? "Weekend" : STATE_LABEL[b.state]}
        </p>
        {market && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <PhaseIcon phase={market.phase} />
            {market.ex.city} {lower(nextLine(market, view.t, view.seconds))}
          </p>
        )}
        <p className="mt-1 text-xs text-dim">{daylight(alt)}</p>
      </>
    );
  } else if (hover.kind === "exchange") {
    const m = view.markets.find((x) => x.ex.id === hover.id)!;
    body = <ExchangeCard m={m} t={view.t} seconds={view.seconds} />;
  } else {
    const a = EXCHANGE_BY_ID.get(hover.from)!;
    const b = EXCHANGE_BY_ID.get(hover.to)!;
    const day = Math.floor(view.t / 86_400_000);
    const gap = (((utcOf(b.zone, day, b.sessions[0][0]) - utcOf(a.zone, day, a.sessions[0][0])) % 86_400_000) + 86_400_000) % 86_400_000;
    body = (
      <>
        <p className="text-sm font-semibold text-ink">
          {a.city} to {b.city}
        </p>
        <p className="mt-1 text-xs text-muted">{gap === 0 ? `${b.city} opens at the same moment` : `${b.city} opens ${countdown(gap)} after ${a.city}`}</p>
        <p className="mt-1 text-xs text-dim">Click to see {b.city} intraday</p>
      </>
    );
  }
  return (
    <div className="pointer-events-none absolute z-10 w-60 max-w-[80%] rounded-xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur-sm" style={style}>
      {body}
    </div>
  );
}

function ExchangeCard({ m, t, seconds }: { m: MarketStatus; t: number; seconds: boolean }) {
  return (
    <>
      <p className="text-sm font-semibold text-ink">{m.ex.city}</p>
      <p className="text-xs text-muted">{m.ex.name}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink">
        <PhaseIcon phase={m.phase} />
        {PHASE_WORD[m.phase]}, {lower(nextLine(m, t, seconds))}
      </p>
      <p className="mt-1 text-xs text-muted">
        Local time <span className="font-mono tabular-nums text-ink">{clockText(m.local.minute)}</span>
      </p>
      <p className={cn("mt-1 text-xs text-muted")}>
        Main index <MoveText move={m.move} /> <span className="text-dim">(simulated)</span>
      </p>
      <p className="mt-1 text-xs text-dim">Click for the intraday chart</p>
    </>
  );
}
