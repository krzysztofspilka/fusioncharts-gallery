"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { sameScale, scaleOf, useChartsReady, type MapScale } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { CRAFT_COLOR, cityMarker, dynamicAttrs, GEO_GROUP, groundMarker, INK, layer, localWhen, mapSource, markerKey, type MapView } from "./SpaceStation.charts";
import {
  BASE_H,
  BASE_W,
  CITIES,
  CITY_BY_ID,
  compass,
  countryAt,
  fmtLat,
  fmtLon,
  GROUND_STATIONS,
  latAt,
  lonAt,
  MAP_ALIAS,
  MAP_TYPE,
  placeAt,
  project,
  STATION_BY_ID,
  sunAltitude,
  sunAt,
  WINDOW,
} from "./SpaceStation.geo";
import { CRAFT_BY_ID, CRAFTS, look, passes, type Burn, type CraftId } from "./SpaceStation.orbit";
import { inTime } from "./SpaceStation.sim";

const PACKS: Pack[] = ["maps"];

type MapInstance = FusionChartInstance & {
  updateMarker?: (id: string, item: Record<string, string>) => void;
  annotations?: { update: (id: string, attrs: Record<string, string>) => void };
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
};

/** A full redraw for a new country under the craft waits this long after the last one. */
const FULL_EVERY = 1500;
/** No two full redraws of any kind come closer than this. */
const MIN_GAP = 900;
/** And longer while the pointer rests on a country or marker: a redraw drops FusionMaps' hover state. */
const HOVER_HOLD = 4000;

type Hover = { kind: "country" | "city" | "ground" | "craft"; id: string; x: number; y: number };

interface Drawn {
  key: string;
  under: string | null;
  scale: MapScale | null;
  at: number;
  busy: number;
  hover: number;
  markers: Map<string, string>;
  items: Map<string, string>;
  retry: ReturnType<typeof setTimeout> | null;
}

export interface SpaceMapProps {
  view: MapView;
  burn: Burn | null;
  label: string;
  onPickCity: (id: string) => void;
  onPickCraft: (id: CraftId) => void;
}

/**
 * The FusionMaps world map. It mounts once; every tick moves the craft, its track and its
 * footprint through `annotations.update`, recolours city and tracking-station markers through
 * `updateMarker`, and redraws the map only when the country under the craft changes.
 */
export function SpaceMap({ view, burn, label, onPickCity, onPickCraft }: SpaceMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(PACKS, MAP_ALIAS);
  const [scale, setScale] = useState<MapScale | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const chart = useRef<MapInstance | null>(null);
  const drawn = useRef<Drawn>({ key: "", under: null, scale: null, at: 0, busy: 1, hover: 0, markers: new Map(), items: new Map(), retry: null });
  const latest = useRef({ view, onPickCity });

  useEffect(() => {
    latest.current = { view, onPickCity };
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    const d = drawn.current;
    return () => {
      ro.disconnect();
      if (d.retry) clearTimeout(d.retry);
    };
  }, []);

  const k = width / WINDOW.w;
  const chartW = Math.round(BASE_W * k);
  const chartH = Math.round(BASE_H * k);
  const height = Math.round(WINDOW.h * k);

  /** Redraws everything: country colours, markers and the annotation group. */
  const full = useRef((c: MapInstance, sc: MapScale) => {
    const v = latest.current.view;
    const d = drawn.current;
    const source = mapSource(v, sc);
    d.key = `${v.mode}|${v.narrow}|${v.craft}`;
    d.under = v.under;
    d.scale = sc;
    d.at = performance.now();
    d.busy = performance.now();
    d.markers = new Map(("markers" in source ? source.markers.items : []).map((m) => [m.id, markerKey(m)]));
    const attrs = dynamicAttrs(layer(v, sc), v.narrow);
    d.items = new Map(Object.entries(attrs).map(([id, a]) => [id, JSON.stringify(a)]));
    c.setChartData(source, "json");
  });

  /** Keeps the map in step with the view: a full redraw when needed, otherwise in-place updates. */
  const sync = useRef(() => {
    const c = chart.current;
    const d = drawn.current;
    if (!c || c.disposed || !c.hasRendered?.()) return;
    const now = performance.now();
    if (d.busy && now - d.busy < 2000) return;
    const sc = scaleOf(c);
    if (!sc) return;
    const v = latest.current.view;
    const key = `${v.mode}|${v.narrow}|${v.craft}`;
    const hovering = d.hover && now - d.hover < HOVER_HOLD;
    if (key !== d.key || !sameScale(d.scale, sc) || (v.under !== d.under && now - d.at >= FULL_EVERY && !hovering)) {
      // Never two full redraws within MIN_GAP: try again once the gap has passed.
      if (now - d.at >= MIN_GAP) {
        full.current(c, sc);
        return;
      }
      if (!d.retry)
        d.retry = setTimeout(
          () => {
            d.retry = null;
            sync.current();
          },
          MIN_GAP - (now - d.at) + 20,
        );
    }
    const states = new Map(v.cities.map((x) => [x.id, x.state]));
    for (const city of CITIES) {
      const m = cityMarker(city, states.get(city.id) ?? "below", city.id === v.city, v.mode, v.narrow);
      const mk = markerKey(m);
      if (d.markers.get(m.id) === mk) continue;
      c.updateMarker?.(m.id, { fillcolor: m.fillcolor, fillalpha: m.fillalpha, bordercolor: m.bordercolor, borderthickness: m.borderthickness });
      d.markers.set(m.id, mk);
    }
    for (const g of GROUND_STATIONS) {
      const m = groundMarker(g.id, v.contacts.includes(g.id), v.mode, v.narrow);
      const mk = markerKey(m);
      if (d.markers.get(m.id) === mk) continue;
      c.updateMarker?.(m.id, { fillcolor: m.fillcolor, fillalpha: m.fillalpha });
      d.markers.set(m.id, mk);
    }
    const ann = c.annotations;
    if (!ann) return;
    const attrs = dynamicAttrs(layer(v, sc), v.narrow);
    for (const [id, a] of Object.entries(attrs)) {
      const s = JSON.stringify(a);
      if (d.items.get(id) === s) continue;
      ann.update(id, a);
      d.items.set(id, s);
    }
  });

  const events = useMemo<FusionRenderProps["events"]>(() => {
    const settle = (e: { sender: FusionChartInstance }) => {
      const c = e.sender as MapInstance;
      if (c.disposed) return;
      chart.current = c;
      // FusionMaps finishes some drawing jobs after renderComplete: wait a moment before the next redraw.
      drawn.current.busy = performance.now() - 1870;
      const sc = scaleOf(c);
      setScale((prev) => (sc && !sameScale(prev, sc) ? sc : prev));
      setTimeout(() => sync.current(), 140);
    };
    const idOf = (args: unknown) => String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
    return {
      renderComplete: settle,
      drawComplete: settle,
      resized: () => setTimeout(() => sync.current(), 0),
      markerClick: (_e, args) => {
        const id = idOf(args);
        if (CITY_BY_ID.has(id)) latest.current.onPickCity(id);
      },
    };
  }, []);

  // Every render (the clock ticks up to four times a second): redraw, or move things in place.
  useEffect(() => {
    sync.current();
  });

  const [initial] = useState(() => mapSource(view, null));

  /**
   * What is under the pointer, in box pixels. Cards come from this hit test rather than from
   * FusionMaps' roll-over events, which can be skipped when the pointer jumps: crafts first,
   * then city and tracking-station markers, then the country from the map's own outlines.
   */
  const hitAt = (x: number, y: number): Omit<Hover, "x" | "y"> | null => {
    if (!scale) return null;
    const dist = (lat: number, lon: number) => {
      const p = project(lat, lon);
      return Math.hypot((p.x - WINDOW.x) * scale.s - x, (p.y - WINDOW.y) * scale.s - y);
    };
    let best: Omit<Hover, "x" | "y"> | null = null;
    let near = view.narrow ? 14 : 18;
    for (const c of CRAFTS) {
      const d = dist(view.fixes[c.id].lat, view.fixes[c.id].lon);
      if (d < near) {
        near = d;
        best = { kind: "craft", id: c.id };
      }
    }
    if (best) return best;
    near = view.narrow ? 8 : 10;
    for (const c of CITIES) {
      const d = dist(c.lat, c.lon);
      if (d < near) {
        near = d;
        best = { kind: "city", id: c.id };
      }
    }
    for (const g of GROUND_STATIONS) {
      const d = dist(g.lat, g.lon);
      if (d < near) {
        near = d;
        best = { kind: "ground", id: g.id };
      }
    }
    if (best) return best;
    const country = countryAt(latAt(y / scale.s + WINDOW.y), lonAt(x / scale.s + WINDOW.x));
    return country ? { kind: "country", id: country.id } : null;
  };

  const overCraft = hover?.kind === "craft";

  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      className="sst-map relative w-full overflow-hidden rounded-xl"
      style={{ height: height || 300, backgroundColor: INK[view.mode].ocean, cursor: overCraft ? "pointer" : undefined }}
      // Capture phase: FusionCharts stops some pointer events on its own shapes.
      onPointerMoveCapture={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const p = { x: e.clientX - r.left, y: e.clientY - r.top };
        const hit = hitAt(p.x, p.y);
        // A redraw drops FusionMaps' own hover colour: hold redraws while the pointer rests on something.
        drawn.current.hover = hit && hit.kind !== "craft" ? performance.now() : 0;
        setHover(hit ? { ...hit, ...p } : null);
      }}
      onPointerDownCapture={(e) => {
        // On touch screens a tap shows the card, and a tap anywhere else hides it first.
        if (e.pointerType !== "mouse") setHover(null);
      }}
      onClickCapture={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const hit = hitAt(e.clientX - r.left, e.clientY - r.top);
        if (hit?.kind === "craft") onPickCraft(hit.id as CraftId);
        // City markers also raise FusionMaps' markerClick; this covers a click just beside one.
        else if (hit?.kind === "city") onPickCity(hit.id);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          setHover(null);
          drawn.current.hover = 0;
        }
      }}
    >
      {/* The annotation group sits above the map: let the pointer through to countries and markers. */}
      <style>{`.sst-map g[class$="-${GEO_GROUP}"]{pointer-events:none}`}</style>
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
      {hover && scale && <HoverCard hover={hover} view={view} burn={burn} scale={scale} width={width} height={height} />}
    </div>
  );
}

const MapCanvas = memo(function MapCanvas({ width, height, source, events }: { width: number; height: number; source: object; events: FusionRenderProps["events"] }) {
  return <FusionRender packs={PACKS} map={MAP_ALIAS} type={MAP_TYPE} width={String(width)} height={String(height)} dataFormat="json" dataSource={source} events={events} />;
});

/* ---------------------------------------------------------------- hover cards */

const TITLE = "text-sm font-semibold text-ink";
const LINE = "mt-1 text-xs text-muted";

function daylight(alt: number): string {
  if (alt > 0) return "Daylight here";
  if (alt > -6) return "Twilight here";
  return "Night here";
}

function HoverCard({ hover, view, burn, scale, width, height }: { hover: Hover; view: MapView; burn: Burn | null; scale: MapScale; width: number; height: number }) {
  const right = hover.x > width / 2;
  const below = hover.y < height * 0.45;
  const style = {
    left: right ? undefined : Math.min(hover.x + 14, width - 16),
    right: right ? Math.max(16, width - hover.x + 14) : undefined,
    top: below ? hover.y + 14 : undefined,
    bottom: below ? undefined : height - hover.y + 14,
  };
  const craft = CRAFT_BY_ID.get(view.craft)!;
  const fix = view.fixes[view.craft];
  let body: ReactNode = null;
  if (hover.kind === "craft") {
    const c = CRAFT_BY_ID.get(hover.id as CraftId)!;
    const f = view.fixes[c.id];
    body = (
      <>
        <p className={TITLE}>
          <span className="mr-1.5 inline-block size-2.5 rounded-full align-middle" style={{ backgroundColor: CRAFT_COLOR[c.id][view.mode] }} aria-hidden="true" />
          {c.name}
        </p>
        <p className="mt-1 font-mono text-xs tabular-nums text-ink">
          {Math.round(f.speed).toLocaleString("en-US")} km/h, {f.alt.toFixed(1)} km up
        </p>
        <p className={LINE}>Over {placeAt(f.lat, f.lon).name}</p>
        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-dim">
          {fmtLat(f.lat)}, {fmtLon(f.lon)}
        </p>
        <p className={LINE}>{f.sunlit ? "In sunlight" : "In Earth's shadow"}</p>
        {c.id !== view.craft && <p className="mt-1 text-xs text-dim">Click to follow it</p>}
      </>
    );
  } else if (hover.kind === "city") {
    body = <CityCard id={hover.id} view={view} burn={burn} />;
  } else if (hover.kind === "ground") {
    const g = STATION_BY_ID.get(hover.id)!;
    const l = look(g, fix);
    const contact = view.contacts.includes(g.id);
    body = (
      <>
        <p className={TITLE}>{g.name} tracking station</p>
        <p className="text-xs text-muted">{g.country}</p>
        <p className={LINE}>
          {contact ? `In contact with ${craft.noun}, ${Math.round(l.el)}° up in the ${compass(l.az)}` : `${craft.name} out of range, ${Math.round(l.range).toLocaleString("en-US")} km away`}
        </p>
      </>
    );
  } else {
    const lat = latAt(hover.y / scale.s + WINDOW.y);
    const lon = lonAt(hover.x / scale.s + WINDOW.x);
    const place = placeAt(lat, lon);
    const under = hover.id === view.under;
    body = (
      <>
        <p className={TITLE}>{place.country?.id === hover.id ? place.country.name : place.name}</p>
        {under && <p className={LINE}>{craft.name} is overhead now</p>}
        <p className={LINE}>{daylight(sunAltitude(sunAt(view.t), lat, lon))}</p>
      </>
    );
  }
  return (
    <div className="pointer-events-none absolute z-10 w-64 max-w-[80%] rounded-xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur-sm" style={style}>
      {body}
    </div>
  );
}

function CityCard({ id, view, burn }: { id: string; view: MapView; burn: Burn | null }) {
  const city = CITY_BY_ID.get(id)!;
  const craft = CRAFT_BY_ID.get(view.craft)!;
  const fix = view.fixes[view.craft];
  const state = view.cities.find((c) => c.id === id)?.state ?? "below";
  const minute = Math.floor(view.t / 60_000);
  const next = useMemo(() => {
    const t = minute * 60_000;
    return passes(view.craft, city, t, t + 3 * 86_400_000, burn).find((p) => p.visibleMs > 0 && p.set > t) ?? null;
  }, [view.craft, city, minute, burn]);
  const l = look(city, fix);
  return (
    <>
      <p className={TITLE}>{city.name}</p>
      <p className="text-xs text-muted">
        {city.country}, {localWhen(view.t, city.zone)} local time
      </p>
      {state === "visible" && (
        <p className="mt-1 text-xs font-medium text-ink">
          {craft.name} visible now, {Math.round(l.el)}° up in the {compass(l.az)}
        </p>
      )}
      {state === "up" && <p className={LINE}>{craft.name} above the horizon, but the sky is too bright or it is in Earth&apos;s shadow</p>}
      <p className={LINE}>
        {next ? (next.rise <= view.t ? "Visible pass under way" : `Next visible pass ${localWhen(next.rise, city.zone)}, in ${inTime(next.rise - view.t)}`) : "No visible pass in the next 3 days"}
      </p>
      {id !== view.city && <p className="mt-1 text-xs text-dim">Click for its passes</p>}
    </>
  );
}
