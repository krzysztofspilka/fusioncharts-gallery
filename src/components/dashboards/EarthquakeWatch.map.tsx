import { memo, useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { LiveChart, scaleOf, type MapInstance, type MapScale } from "@/components/dashboards/kit";
import { CITIES, FAULTS, LAND, MAP_ALIAS, MAP_TYPE, PLATE, project, type City, type Fault, type Point } from "@/components/dashboards/EarthquakeWatch.geo";
import {
  COAST_GLOW,
  FAULT,
  FAULT_HOT,
  GRATICULE,
  INK,
  mapSource,
  MUTED,
  NEIGHBOUR,
  OCEAN,
  PLATE as PLATE_COLOR,
  SEA_TEXT,
  shadesKey,
  SURFACE,
  type CountyShade,
} from "@/components/dashboards/EarthquakeWatch.charts";

const MAP_PACKS: Pack[] = ["maps"];
/** A frame a little wider than the map at any size, in base units. The land data is clipped to it. */
const FRAME = { x0: -300, y0: -120, x1: 905, y1: 820 };
/** Faults labelled along their line at desktop sizes. The others show their name on hover. */
const LABELLED = new Set([1, 55, 54, 125, 126, 69, 127, 51, 60, 81, 30]);
/** Shortest time between two redraws of the county colours, in ms. A redraw repaints every county. */
const SHADE_GAP = 1500;

const ringsPath = (rings: Point[][]) => rings.map((r) => `M${r.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("L")}Z`).join("");
const linesPath = (lines: Point[][]) => lines.map((l) => `M${l.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("L")}`).join("");

const LAND_PATH = ringsPath(LAND);
const OCEAN_PATH = `M${FRAME.x0},${FRAME.y0}H${FRAME.x1}V${FRAME.y1}H${FRAME.x0}Z${LAND_PATH}`;
const FAULT_PATHS = FAULTS.map((f) => linesPath(f.lines));

/** Parallels and meridians every 2°, as straight lines: the map is a Mercator projection. */
const GRATICULE_PATH = [
  ...[32, 34, 36, 38, 40, 42].map((lat) => {
    const y = project(lat, -120).y;
    return `M${FRAME.x0},${y.toFixed(1)}H${FRAME.x1}`;
  }),
  ...[-128, -126, -124, -122, -120, -118, -116, -114].map((lon) => {
    const x = project(37, lon).x;
    return `M${x.toFixed(1)},${FRAME.y0}V${FRAME.y1}`;
  }),
].join("");

const LAT_LABELS = [34, 36, 38, 40].map((lat) => ({ lat, y: project(lat, -120).y }));

/** Whether a city is labelled at this size: the largest always, smaller ones as the map grows. */
export const cityShown = (c: City, narrow: boolean, scale: MapScale) => c.rank === 1 || (!narrow && c.rank === 2) || (scale.s * 605 > 470 && c.rank === 3);

const transformOf = (scale: MapScale) => `translate(${scale.tx} ${scale.ty}) scale(${scale.s})`;

/** The sea, the coast and the graticule, under the county map. Drawn once per size and theme. */
const BaseLayer = memo(function BaseLayer({ scale, mode, narrow }: { scale: MapScale; mode: ChartMode; narrow: boolean }) {
  const px = (n: number) => n / scale.s;
  const id = `eq-ocean-${mode}`;
  const left = -scale.tx / scale.s;
  const seaY = project(narrow ? 36.2 : 36.45, -124).y;
  const triple = PLATE.triple;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={OCEAN_PATH} clipRule="evenodd" />
        </clipPath>
      </defs>
      <g transform={transformOf(scale)}>
        <path d={OCEAN_PATH} fill={OCEAN[mode]} fillRule="evenodd" />
        <path d={LAND_PATH} fill={NEIGHBOUR[mode]} />
        <g clipPath={`url(#${id})`}>
          <path d={GRATICULE_PATH} fill="none" stroke={GRATICULE[mode]} strokeWidth={px(0.8)} strokeDasharray={`${px(2)} ${px(3)}`} />
          <path d={LAND_PATH} fill="none" stroke={COAST_GLOW[mode]} strokeOpacity={mode === "dark" ? 0.16 : 0.9} strokeWidth={px(14)} strokeLinejoin="round" />
          <path d={LAND_PATH} fill="none" stroke={COAST_GLOW[mode]} strokeOpacity={mode === "dark" ? 0.28 : 1} strokeWidth={px(5)} strokeLinejoin="round" />
        </g>
        <path d={LAND_PATH} fill="none" stroke={mode === "dark" ? "#4f6f9f" : "#8fb0d6"} strokeOpacity={0.9} strokeWidth={px(0.8)} />
        {!narrow &&
          LAT_LABELS.map((l) => (
            <text key={l.lat} x={left + px(6)} y={l.y - px(3)} fontSize={px(9.5)} fill={SEA_TEXT[mode]} fontFamily="ui-monospace, monospace">
              {l.lat}° N
            </text>
          ))}
        <text x={left + px(narrow ? 10 : 30)} y={seaY} fontSize={px(narrow ? 9 : 12)} letterSpacing={px(narrow ? 2 : 4)} fill={SEA_TEXT[mode]} fontWeight={500}>
          {narrow ? (
            <>
              <tspan x={left + px(10)}>PACIFIC</tspan>
              <tspan x={left + px(10)} dy={px(12)}>
                OCEAN
              </tspan>
            </>
          ) : (
            "PACIFIC OCEAN"
          )}
        </text>
        {!narrow && (
          <text x={triple.x - px(8)} y={triple.y + px(16)} textAnchor="end" fontSize={px(9.5)} fontStyle="italic" fill={SEA_TEXT[mode]}>
            <tspan x={triple.x - px(8)}>Mendocino</tspan>
            <tspan x={triple.x - px(8)} dy={px(11)}>triple junction</tspan>
          </text>
        )}
      </g>
    </svg>
  );
});

/** One arrow of plate motion, `len` pixels long, centred on `at`, pointing along `deg` clockwise from north. */
function PlateArrow({ at, deg, len, color, px }: { at: Point; deg: number; len: number; color: string; px: (n: number) => number }) {
  const dx = Math.sin((deg * Math.PI) / 180);
  const dy = -Math.cos((deg * Math.PI) / 180);
  const half = px(len / 2);
  const tip = { x: at.x + dx * half, y: at.y + dy * half };
  const tail = { x: at.x - dx * half, y: at.y - dy * half };
  const head = px(7);
  const side = (s: number) => ({ x: tip.x - dx * head + -dy * head * 0.55 * s, y: tip.y - dy * head + dx * head * 0.55 * s });
  const a = side(1);
  const b = side(-1);
  return (
    <g stroke={color} strokeWidth={px(1.8)} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.85}>
      <path d={`M${tail.x},${tail.y}L${tip.x},${tip.y}`} />
      <path d={`M${a.x},${a.y}L${tip.x},${tip.y}L${b.x},${b.y}`} />
    </g>
  );
}

/** Faults, plate motion and cities, over the county map. Redrawn only when the active fault, size or theme changes. */
const FaultLayer = memo(function FaultLayer({ scale, mode, narrow, active }: { scale: MapScale; mode: ChartMode; narrow: boolean; active: number | null }) {
  const px = (n: number) => n / scale.s;
  const halo = { stroke: mode === "dark" ? "#1a1d26" : "#ffffff", strokeWidth: px(3), paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const hot = active === null ? null : FAULTS[active];
  const cities = CITIES.filter((c) => cityShown(c, narrow, scale));
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <g transform={transformOf(scale)}>
        <path d={FAULT_PATHS.join("")} fill="none" stroke={FAULT[mode]} strokeOpacity={hot ? 0.45 : 0.75} strokeWidth={px(1.1)} strokeLinecap="round" strokeLinejoin="round" />
        {hot && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={FAULT_PATHS[hot.index]} stroke={FAULT_HOT[mode]} strokeOpacity={0.3} strokeWidth={px(7)} />
            <path d={FAULT_PATHS[hot.index]} stroke={FAULT_HOT[mode]} strokeWidth={px(2.4)} />
          </g>
        )}
        {!narrow &&
          FAULTS.filter((f) => LABELLED.has(f.id) || f === hot).map((f) => (
            <text
              key={f.id}
              transform={`translate(${f.anchor.x} ${f.anchor.y}) rotate(${f.anchor.angle})`}
              y={-px(4)}
              textAnchor="middle"
              fontSize={px(f === hot ? 11 : 9.5)}
              fontStyle="italic"
              fontWeight={f === hot ? 600 : 400}
              fill={f === hot ? FAULT_HOT[mode] : FAULT[mode]}
              fillOpacity={f === hot ? 1 : 0.95}
              {...halo}
            >
              {f.label}
            </text>
          ))}
        <PlateArrow at={PLATE.pacific} deg={PLATE.azimuth} len={narrow ? 30 : 42} color={PLATE_COLOR[mode]} px={px} />
        <PlateArrow at={PLATE.northAmerica} deg={PLATE.azimuth + 180} len={narrow ? 30 : 42} color={PLATE_COLOR[mode]} px={px} />
        {!narrow && (
          <>
            <text x={PLATE.pacific.x} y={PLATE.pacific.y + px(30)} textAnchor="middle" fontSize={px(10)} fontStyle="italic" fill={PLATE_COLOR[mode]}>
              <tspan x={PLATE.pacific.x}>Pacific plate</tspan>
              <tspan x={PLATE.pacific.x} dy={px(12)} fillOpacity={0.8}>
                about 5 cm a year
              </tspan>
            </text>
            <text x={PLATE.northAmerica.x + px(6)} y={PLATE.northAmerica.y + px(32)} textAnchor="middle" fontSize={px(10)} fontStyle="italic" fill={PLATE_COLOR[mode]} {...halo}>
              North American plate
            </text>
          </>
        )}
        {cities.map((c) => {
          // A label that would run off the left edge goes on the right instead.
          const side = c.side === "left" && c.x * scale.s + scale.tx < c.name.length * 6 + 10 ? "right" : c.side;
          return (
          <g key={c.name}>
            <circle cx={c.x} cy={c.y} r={px(c.rank === 1 ? 2.6 : 2.1)} fill={INK[mode]} fillOpacity={0.85} stroke={SURFACE[mode]} strokeWidth={px(1)} />
            <text
              x={c.x + px(side === "left" ? -5 : 5)}
              y={c.y + px(3.5)}
              textAnchor={side === "left" ? "end" : "start"}
              fontSize={px(c.rank === 1 ? 10.5 : 9.5)}
              fontWeight={c.rank === 1 ? 500 : 400}
              fill={c.rank === 1 ? INK[mode] : MUTED[mode]}
              fillOpacity={0.85}
              {...halo}
            >
              {c.name}
            </text>
          </g>
          );
        })}
      </g>
    </svg>
  );
});

type MapChart = MapInstance & { setChartData: (data: object, format: string) => void };

export interface QuakeMapProps {
  mode: ChartMode;
  narrow: boolean;
  /** Change it to rebuild the map from scratch. */
  version: string;
  /** County colours and tooltips. */
  shades: Record<string, CountyShade> | null;
  label: string;
  /** SVG drawn above the faults, in the map's base units. It also gets the map's size in pixels. */
  overlay?: (scale: MapScale, size: { w: number; h: number }) => ReactNode;
  /** Which top corner the fault card takes. */
  cardSide?: "left" | "right";
  /** A click on the map, in base units. Without it, a click pins the fault under the pointer. */
  onPoint?: (p: Point) => void;
  /** A second line for the fault card, such as its share of the day's quakes. */
  faultNote?: (fault: Fault) => string | null;
  /** HTML laid over the map, such as a callout. A function gets the map's scale, to place things by base units. */
  children?: ReactNode | ((scale: MapScale | null) => ReactNode);
}

export function QuakeMap({ mode, narrow, version, shades, label, overlay, onPoint, faultNote, cardSide = "right", children }: QuakeMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<MapChart | null>(null);
  const drawn = useRef({ key: "", at: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scale, setScale] = useState<MapScale | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const latest = useRef({ shades, mode });
  useEffect(() => {
    latest.current = { shades, mode };
  });

  const events = useMemo(() => {
    const read = (chart: MapInstance) => {
      const el = box.current;
      if (el) setSize((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
      const next = scaleOf(chart);
      setScale((prev) => (next && (!prev || prev.s !== next.s || prev.tx !== next.tx || prev.ty !== next.ty) ? next : prev));
    };
    return {
      renderComplete: (e: { sender: FusionChartInstance }) => {
        const chart = e.sender as MapChart;
        if (chart !== chartRef.current) {
          chartRef.current = chart;
          drawn.current = { key: shadesKey(latest.current.shades), at: performance.now() };
        }
        read(chart);
      },
      drawComplete: (e: { sender: FusionChartInstance }) => read(e.sender as MapInstance),
      resized: (e: { sender: FusionChartInstance }) => read(e.sender as MapInstance),
    };
  }, []);

  useEffect(() => {
    chartRef.current = null;
  }, [version]);

  // Push new county colours, at most once every SHADE_GAP ms.
  const key = shadesKey(shades);
  useEffect(() => {
    const push = () => {
      timer.current = null;
      const chart = chartRef.current;
      if (!chart || chart.disposed) return;
      const nextKey = shadesKey(latest.current.shades);
      if (nextKey === drawn.current.key) return;
      drawn.current = { key: nextKey, at: performance.now() };
      chart.setChartData(mapSource(latest.current.shades, latest.current.mode), "json");
    };
    if (key === drawn.current.key || timer.current) return;
    const wait = Math.max(0, SHADE_GAP - (performance.now() - drawn.current.at));
    timer.current = setTimeout(push, wait);
  }, [key]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const toBase = (e: { clientX: number; clientY: number }): Point | null => {
    const el = box.current;
    if (!el || !scale) return null;
    const r = el.getBoundingClientRect();
    return { x: (e.clientX - r.left - scale.tx) / scale.s, y: (e.clientY - r.top - scale.ty) / scale.s };
  };

  /** The fault within a few pixels of the pointer. */
  const faultAt = (p: Point): number | null => {
    if (!scale) return null;
    const reach = (narrow ? 12 : 7) / scale.s;
    let best: number | null = null;
    let d = reach;
    for (const f of FAULTS) {
      for (const line of f.lines) {
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1];
          const b = line[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
          const dd = Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
          if (dd < d) {
            d = dd;
            best = f.index;
          }
        }
      }
    }
    return best;
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    if ((e.target as Element).closest?.("[data-quake]")) {
      if (hover !== null) setHover(null);
      return;
    }
    const p = toBase(e);
    const next = p ? faultAt(p) : null;
    if (next !== hover) setHover(next);
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.("[data-quake], button, a")) return;
    const p = toBase(e);
    if (!p) return;
    if (onPoint) {
      onPoint(p);
      return;
    }
    const f = faultAt(p);
    setPinned((cur) => (f === null || f === cur ? null : f));
  };

  const active = pinned ?? hover;
  const fault = active === null ? null : FAULTS[active];
  const note = fault && faultNote ? faultNote(fault) : null;

  return (
    <div
      ref={box}
      className="relative h-[360px] w-full overflow-hidden rounded-xl sm:h-[440px]"
      style={{ backgroundColor: OCEAN[mode], cursor: onPoint ? "crosshair" : hover !== null ? "pointer" : undefined }}
      onPointerMove={onMove}
      onPointerLeave={() => setHover(null)}
      onClick={onClick}
    >
      {scale && <BaseLayer scale={scale} mode={mode} narrow={narrow} />}
      <LiveChart
        packs={MAP_PACKS}
        map={MAP_ALIAS}
        type={MAP_TYPE}
        label={label}
        className="absolute inset-0 [&_.fc-canvas]:bg-transparent!"
        version={version}
        events={events}
        build={() => mapSource(shades, mode)}
      />
      {scale && <FaultLayer scale={scale} mode={mode} narrow={narrow} active={active} />}
      {scale && overlay && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden" aria-hidden="true">
          <g transform={transformOf(scale)}>{overlay(scale, size)}</g>
        </svg>
      )}
      {typeof children === "function" ? children(scale) : children}
      {fault && (
        <div className={cn("pointer-events-none absolute top-3 max-w-[60%] rounded-lg border border-line bg-surface/95 px-3 py-2 text-xs", cardSide === "left" ? "left-3" : "right-3")} role="status">
          <p className="font-semibold text-ink">{fault.name}</p>
          {note && <p className="mt-0.5 text-muted">{note}</p>}
        </div>
      )}
      <p className="pointer-events-none absolute bottom-8 left-3 max-w-[45%] text-[10px] leading-tight text-dim">Faults: USGS and California Geological Survey</p>
    </div>
  );
}
