import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, fmtCompact, fmtInt, Kpi, KpiStrip, LiveChart, Panel, StatusBar, useReducedMotion, type MapScale, type Status } from "@/components/dashboards/kit";
import { CITIES, kmPerUnit, PRESETS, project, toPolyline, type Point, type Preset } from "@/components/dashboards/EarthquakeWatch.geo";
import {
  alertSeconds,
  buildScenario,
  energyVsNorthridge,
  impactOf,
  level,
  MAG_MAX,
  MAG_MIN,
  mmiAtPoint,
  roman,
  runSeconds,
  TIME_SCALE,
  V_P,
  V_S,
  type Impact,
  type Scenario,
} from "@/components/dashboards/EarthquakeWatch.model";
import { arrivalSource, countyShades, INK, mmiColor, P_WAVE, peopleSource, S_WAVE, SURFACE, warningSource } from "@/components/dashboards/EarthquakeWatch.charts";
import { PEOPLE_TOTAL } from "@/components/dashboards/EarthquakeWatch.data";
import { cityShown, QuakeMap } from "@/components/dashboards/EarthquakeWatch.map";
import { ChartKey, Glyph, MapLegend } from "@/components/dashboards/EarthquakeWatch.parts";

const BAR_PACKS: Pack[] = ["charts"];
const DEFAULT_DEPTH = 10;
const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

type Phase = "idle" | "running" | "done";

/** Where the quake starts. A historic quake's own setup holds only while the magnitude is its own. */
interface Place {
  at: Point;
  depth: number;
  preset: Preset | null;
}

const placeOf = (p: Preset): Place => ({ at: project(p.lat, p.lon), depth: p.depth, preset: p });

const energyText = (e: number) => {
  if (e >= 1.5) return `About ${e >= 10 ? fmtInt(e) : e.toFixed(1)} times the energy of Northridge`;
  if (e > 0.67) return "About the energy of Northridge";
  return `About 1/${fmtInt(1 / e)} of the energy of Northridge`;
};

const coord = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(3)}° ${v >= 0 ? pos : neg}`;

/* The overlay drawn on the map while a scenario is set, in base units. */

/** The front of a wave at the surface, km from the epicentre, `t` seconds after the quake. */
const surfaceFront = (t: number, v: number, depth: number) => Math.sqrt(Math.max(0, (v * t) ** 2 - depth * depth));

/** Band opacity by shaking level: weak shaking stays a light wash, strong shaking reads at a glance. */
const BAND_ALPHA: Record<number, number> = { 3: 0.1, 4: 0.16, 5: 0.24, 6: 0.32, 7: 0.4, 8: 0.48, 9: 0.55, 10: 0.62 };

interface ZoneImage {
  href: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * ShakeMap-style shaking zones as one image: each cell takes the level at its distance from the rupture, with a crisp
 * line where the level changes. Drawn once per scenario, in base units, so the map can scale it.
 */
function zoneImage(sc: Scenario, impact: Impact): ZoneImage | null {
  if (typeof document === "undefined" || !impact.zones.length) return null;
  const outer = impact.zones[0].km / kmPerUnit(sc.epicentre.y);
  const xs = sc.rupture.map((p) => p.x);
  const ys = sc.rupture.map((p) => p.y);
  const x0 = Math.max(-300, Math.min(...xs) - outer * 1.15);
  const x1 = Math.min(905, Math.max(...xs) + outer * 1.15);
  const y0 = Math.max(-120, Math.min(...ys) - outer * 1.15);
  const y1 = Math.min(820, Math.max(...ys) + outer * 1.15);
  const step = Math.max(1, Math.max(x1 - x0, y1 - y0) / 560);
  const cols = Math.max(1, Math.ceil((x1 - x0) / step));
  const rows = Math.max(1, Math.ceil((y1 - y0) / step));
  const radii = impact.zones.map((z) => z.km);
  const levels = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 0.5) * step;
    const k = kmPerUnit((y + sc.epicentre.y) / 2);
    for (let c = 0; c < cols; c++) {
      const d = toPolyline({ x: x0 + (c + 0.5) * step, y }, sc.rupture) * k;
      let lv = 0;
      for (let i = radii.length - 1; i >= 0; i--) {
        if (d <= radii[i]) {
          lv = impact.zones[i].level;
          break;
        }
      }
      levels[r * cols + c] = lv;
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(cols, rows);
  const colours = new Map<number, number[]>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const lv = levels[i];
      const right = c + 1 < cols ? levels[i + 1] : lv;
      const below = r + 1 < rows ? levels[i + cols] : lv;
      const edge = Math.max(lv, right, below);
      const isEdge = right !== lv || below !== lv;
      const use = isEdge ? edge : lv;
      if (!use) continue;
      let rgb = colours.get(use);
      if (!rgb) {
        rgb = rgbOf(mmiColor(use));
        colours.set(use, rgb);
      }
      img.data[i * 4] = rgb[0];
      img.data[i * 4 + 1] = rgb[1];
      img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = Math.round((isEdge ? 0.9 : BAND_ALPHA[use]) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return { href: canvas.toDataURL("image/png"), x: x0, y: y0, w: cols * step, h: rows * step };
}

const BADGE_H = 15;

/** The clock card's corner, kept free of city badges. */
const CLOCK_BOX = { w: 190, h: 96 };
const CLOCK_BOX_NARROW = { w: 110, h: 60 };

function ScenarioLayer({
  scale,
  size,
  sc,
  impact,
  zones,
  phase,
  t,
  mode,
  narrow,
}: {
  scale: MapScale;
  size: { w: number; h: number };
  sc: Scenario;
  impact: Impact;
  zones: ZoneImage | null;
  phase: Phase;
  t: number;
  mode: ChartMode;
  narrow: boolean;
}) {
  const px = (n: number) => n / scale.s;
  const k = kmPerUnit(sc.epicentre.y);
  const ink = INK[mode];
  const halo = SURFACE[mode];
  const live = phase !== "idle";
  const sFront = phase === "done" ? Infinity : surfaceFront(t, V_S, sc.depth);
  const pFront = surfaceFront(t, V_P, sc.depth);
  const clipId = `eq-front-${mode}`;
  // Labels go out from the epicentre at right angles to the rupture, on its north-east side.
  const a = sc.rupture[0];
  const b = sc.rupture[sc.rupture.length - 1];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  let nx = len > 1e-3 ? -(b.y - a.y) / len : 0.6;
  let ny = len > 1e-3 ? (b.x - a.x) / len : -0.8;
  if (nx - ny < 0) [nx, ny] = [-nx, -ny];
  // The rupture grows from the epicentre at about 3 km/s.
  const grown = phase === "running" ? (t * 3) / k : Infinity;
  const fronts = phase === "running" && t > 0;
  const sColor = mode === "dark" ? "#ff6b9d" : "#d93a72";

  // Zone labels sit on the zone edges, north-east of the epicentre. Small zones show their colour only.
  const zoneLabels = narrow ? [] : impact.zones.filter((z) => (z.km / k) * scale.s >= 30);
  // City badges: the strongest shaking first, skipping any that would cover a label, another badge or the clock.
  const placed: { x: number; y: number; w: number; h: number }[] = zoneLabels.map((z) => ({
    x: (sc.epicentre.x + (nx * z.km) / k) * scale.s + scale.tx,
    y: (sc.epicentre.y + (ny * z.km) / k) * scale.s + scale.ty - 8,
    w: 30,
    h: 14,
  }));
  const clock = narrow ? CLOCK_BOX_NARROW : CLOCK_BOX;
  if (live) placed.push({ x: size.w - clock.w / 2, y: 0, w: clock.w, h: clock.h });
  const badges: ReactNode[] = [];
  if (live) {
    const shown = impact.cities.filter((c) => cityShown(c.city, narrow, scale)).slice(0, narrow ? 6 : 10);
    for (const c of [...shown].sort((p, q) => q.mmi - p.mmi)) {
      const reached = phase === "done" || t >= c.sArrival;
      const warned = t >= impact.alert && !reached && c.warning > 0.5;
      if (!reached && !warned) continue;
      const lv = level(c.mmi);
      const text = reached ? roman(lv) : `${Math.max(0, Math.ceil(c.sArrival - t))} s`;
      const w = 10 + text.length * 6.2;
      const cx = c.city.x * scale.s + scale.tx;
      const cy = c.city.y * scale.s + scale.ty;
      const free = (y: number) => !placed.some((o) => Math.abs(o.x - cx) < (o.w + w) / 2 + 2 && y < o.y + o.h + 2 && o.y < y + BADGE_H + 2);
      const spot = [cy - 23, cy + 8].find(free);
      if (spot === undefined) continue;
      placed.push({ x: cx, y: spot, w, h: BADGE_H });
      badges.push(
        <g key={c.city.name} transform={`translate(${(cx - scale.tx) / scale.s} ${(spot - scale.ty) / scale.s}) scale(${1 / scale.s})`}>
          <rect x={-w / 2} y={0} width={w} height={BADGE_H} rx={4} fill={reached ? mmiColor(Math.max(3, lv)) : halo} stroke={reached ? halo : ink} strokeWidth={1} />
          <text x={0} y={BADGE_H / 2 + 3.6} textAnchor="middle" fontSize={10} fontWeight={700} fill={reached ? (lv >= 9 ? "#ffffff" : "#14161d") : ink} fontFamily="ui-monospace, monospace">
            {text}
          </text>
        </g>,
      );
    }
  }

  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={Number.isFinite(sFront) ? sFront / k : 5000} />
        </clipPath>
      </defs>
      {zones && (
        <>
          <image href={zones.href} x={zones.x} y={zones.y} width={zones.w} height={zones.h} preserveAspectRatio="none" opacity={phase === "done" ? 1 : live ? 0.3 : 0.65} />
          {phase === "running" && <image href={zones.href} x={zones.x} y={zones.y} width={zones.w} height={zones.h} preserveAspectRatio="none" clipPath={`url(#${clipId})`} />}
        </>
      )}
      {zoneLabels.map((z) => {
          const r = z.km / k;
          return (
            <text
              key={`l${z.level}`}
              x={sc.epicentre.x + nx * r}
              y={sc.epicentre.y + ny * r + px(4)}
              textAnchor="middle"
              fontSize={px(10.5)}
              fontWeight={700}
              fill={ink}
              stroke={halo}
              strokeWidth={px(3)}
              paintOrder="stroke"
              fontFamily="ui-monospace, monospace"
            >
              {roman(z.level)}
            </text>
          );
        })}
      {live && t >= impact.alert && (impact.lateKm / k) * scale.s > 8 && (
        <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={impact.lateKm / k} fill="none" stroke={ink} strokeOpacity={0.6} strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      )}
      <RuptureLine points={sc.rupture} epicentre={sc.epicentre} grown={grown} ink={ink} />
      {fronts && (
        <g fill="none">
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={pFront / k} stroke={P_WAVE[mode]} strokeOpacity={0.25} strokeWidth={6} vectorEffect="non-scaling-stroke" />
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={pFront / k} stroke={P_WAVE[mode]} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={sFront / k} stroke={sColor} strokeOpacity={0.12} strokeWidth={22} vectorEffect="non-scaling-stroke" />
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={sFront / k} stroke={sColor} strokeOpacity={0.3} strokeWidth={9} vectorEffect="non-scaling-stroke" />
          <circle cx={sc.epicentre.x} cy={sc.epicentre.y} r={sFront / k} stroke={S_WAVE[mode]} strokeWidth={2.4} vectorEffect="non-scaling-stroke" />
          {(pFront / k) * scale.s > 24 && (
            <text x={sc.epicentre.x} y={sc.epicentre.y - pFront / k - px(5)} textAnchor="middle" fontSize={px(10)} fontWeight={700} fill={P_WAVE[mode]} stroke={halo} strokeWidth={px(3)} paintOrder="stroke">
              P
            </text>
          )}
          {(sFront / k) * scale.s > 24 && (
            <text x={sc.epicentre.x} y={sc.epicentre.y - sFront / k - px(6)} textAnchor="middle" fontSize={px(11)} fontWeight={700} fill={sColor} stroke={halo} strokeWidth={px(3)} paintOrder="stroke">
              S
            </text>
          )}
        </g>
      )}
      <Epicentre at={sc.epicentre} ink={ink} halo={halo} px={px} />
      {badges}
    </>
  );
}

function RuptureLine({ points, epicentre, grown, ink }: { points: Point[]; epicentre: Point; grown: number; ink: string }) {
  const shown = Number.isFinite(grown) ? points.filter((p) => Math.hypot(p.x - epicentre.x, p.y - epicentre.y) <= grown) : points;
  // While it grows, the line ends where the rupture front has reached in each direction.
  const pts = shown.length >= 2 ? shown : [epicentre, epicentre];
  const d = `M${pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join("L")}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#ff3b5c" strokeOpacity={0.45} strokeWidth={7} vectorEffect="non-scaling-stroke" />
      <path d={d} stroke={ink} strokeWidth={2.6} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

function Epicentre({ at, ink, halo, px }: { at: Point; ink: string; halo: string; px: (n: number) => number }) {
  const r = px(8);
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    return `${(at.x + Math.cos(a) * rr).toFixed(2)},${(at.y + Math.sin(a) * rr).toFixed(2)}`;
  }).join(" ");
  return <polygon points={pts} fill={ink} stroke={halo} strokeWidth={px(1.5)} strokeLinejoin="round" />;
}

/* The builder. */

const Builder = memo(function Builder({
  mag,
  preset,
  sc,
  phase,
  onMag,
  onPreset,
  onRun,
  onClear,
}: {
  mag: number;
  preset: Preset | null;
  sc: Scenario | null;
  phase: Phase;
  onMag: (mag: number) => void;
  onPreset: (p: Preset) => void;
  onRun: () => void;
  onClear: () => void;
}) {
  const energy = energyVsNorthridge(mag);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="eq-mag" className={LABEL}>
            Magnitude
          </label>
          <output htmlFor="eq-mag" className="font-mono leading-none font-semibold tracking-tight text-ink tabular-nums" aria-live="polite">
            <span className="text-2xl text-muted">M</span>
            <span className="text-6xl">{mag.toFixed(1)}</span>
          </output>
        </div>
        <input
          id="eq-mag"
          type="range"
          min={MAG_MIN}
          max={MAG_MAX}
          step={0.1}
          value={mag}
          onChange={(e) => onMag(Number(e.target.value))}
          className="mt-3 h-10 w-full cursor-pointer accent-brand"
          aria-valuetext={`Magnitude ${mag.toFixed(1)}`}
        />
        <div className="flex justify-between font-mono text-[11px] text-dim" aria-hidden="true">
          {[4, 5, 6, 7, 8].map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{energyText(energy)}</p>
      </div>

      <div>
        <p className={LABEL}>Or pick a historic quake</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PRESETS.map((p) => {
            const on = preset?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onPreset(p)}
                aria-pressed={on}
                className={cn(CONTROL, "h-auto min-w-0 flex-col items-start gap-0 py-1.5 text-left", on && "border-brand2 bg-control-selected text-ink")}
              >
                <span className="w-full truncate font-medium">{p.label}</span>
                <span className="font-mono text-[11px] text-muted">
                  {p.year}, M{p.mag.toFixed(1)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className={LABEL}>Epicentre</p>
        {sc ? (
          <div className="mt-1.5">
            <p className="text-base font-semibold text-ink">{sc.fault ?? "No mapped fault nearby"}</p>
            <p className="font-mono text-xs text-muted tabular-nums">
              {coord(sc.lat, "N", "S")}, {coord(sc.lon, "E", "W")}, {sc.depth.toFixed(1)} km deep
            </p>
          </div>
        ) : (
          <p className="mt-1.5 text-sm text-muted">Click the map to drop one</p>
        )}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onRun} disabled={!sc || phase === "running"} className={cn(CONTROL, "h-12 flex-1 justify-center border-brand bg-brand text-base font-semibold text-white disabled:opacity-60")}>
          <Glyph name="quake" className="size-4" />
          {phase === "running" ? "Running" : phase === "done" ? "Run again" : "Run scenario"}
        </button>
        <button type="button" onClick={onClear} disabled={!sc} className={cn(CONTROL, "h-12 justify-center")}>
          <Glyph name="clear" />
          Clear
        </button>
      </div>
    </div>
  );
});

/* Charts that update when the scenario changes, after it settles. */

function ImpactChart({
  type,
  label,
  className,
  version,
  build,
  dataKey,
}: {
  type: string;
  label: string;
  className: string;
  version: string;
  build: () => object;
  dataKey: string;
}) {
  const chart = useRef<FusionChartInstance | null>(null);
  const drawn = useRef(dataKey);
  const latest = useRef(build);
  useEffect(() => {
    latest.current = build;
  });
  const ready = useCallback((c: FusionChartInstance) => {
    chart.current = c;
  }, []);
  useEffect(() => {
    chart.current = null;
  }, [version]);
  useEffect(() => {
    if (dataKey === drawn.current) return;
    const id = setTimeout(() => {
      const c = chart.current;
      if (!c || c.disposed) return;
      drawn.current = dataKey;
      c.setChartData(latest.current(), "json");
    }, 220);
    return () => clearTimeout(id);
  }, [dataKey]);
  return <LiveChart packs={BAR_PACKS} type={type} label={label} className={className} version={version} build={build} onReady={ready} />;
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-surface/85 px-6 text-center text-sm text-muted">{children}</div>;
}

/* The view. */

export function ScenarioView({ mode, narrow, switcher }: { mode: ChartMode; narrow: boolean; switcher: ReactNode }) {
  const still = useReducedMotion();
  const [mag, setMag] = useState(PRESETS[0].mag);
  const [place, setPlace] = useState<Place | null>(() => placeOf(PRESETS[0]));
  const [phase, setPhase] = useState<Phase>("idle");
  const [run, setRun] = useState<{ start: number; seconds: number } | null>(null);
  const [t, setT] = useState(0);

  const preset = place?.preset && place.preset.mag === mag ? place.preset : null;
  const sc = useMemo(() => (place ? buildScenario({ mag, depth: place.depth, at: place.at, preset }) : null), [place, mag, preset]);
  const impact = useMemo(() => (sc ? impactOf(sc) : null), [sc]);
  const zones = useMemo(() => (sc && impact ? zoneImage(sc, impact) : null), [sc, impact]);
  const seconds = sc && impact ? runSeconds(sc, impact) : 0;

  // The wave clock runs only while a scenario plays, at most 30 frames a second, and stops at the end.
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    let last = -Infinity;
    const frame = (now: number) => {
      const real = ((now - run.start) / 1000) * TIME_SCALE;
      if (real >= run.seconds) {
        setT(run.seconds);
        setRun(null);
        setPhase("done");
        return;
      }
      if (now - last >= 33) {
        last = now;
        setT(real);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const stop = useCallback(() => {
    setRun(null);
    setPhase("idle");
    setT(0);
  }, []);
  const onMag = useCallback(
    (next: number) => {
      stop();
      setMag(Math.round(next * 10) / 10);
    },
    [stop],
  );
  const onPreset = useCallback(
    (p: Preset) => {
      stop();
      setMag(p.mag);
      setPlace(placeOf(p));
    },
    [stop],
  );
  const onClear = useCallback(() => {
    stop();
    setPlace(null);
  }, [stop]);
  const onPoint = useCallback(
    (p: Point) => {
      stop();
      setPlace({ at: p, depth: DEFAULT_DEPTH, preset: null });
    },
    [stop],
  );
  const onRun = useCallback(() => {
    if (still) {
      setT(seconds);
      setPhase("done");
      return;
    }
    setT(0);
    setPhase("running");
    setRun({ start: performance.now(), seconds });
  }, [still, seconds]);

  const chartVersion = `${mode}-${narrow}`;
  const dataKey = sc ? `${sc.mag}|${sc.epicentre.x.toFixed(2)}|${sc.epicentre.y.toFixed(2)}|${sc.depth}|${sc.preset ?? ""}` : "none";
  const shades = useMemo(() => (sc ? countyShades((p) => mmiAtPoint(sc, p), false) : null), [sc]);
  const strong = impact ? impact.people.slice(6).reduce((a, n) => a + n, 0) : 0;
  const peak = sc ? level(Math.max(...CITIES.map((c) => mmiAtPoint(sc, c)))) : 0;
  const status: Status = peak >= 8 ? "critical" : peak >= 6 ? "watch" : "normal";
  const title = sc ? `M${sc.mag.toFixed(1)} ${sc.fault ? `on the ${sc.fault}` : "away from mapped faults"}` : "Drop an epicentre to start";
  const detail = preset ? `${preset.year} ${preset.label} quake, model estimate` : "Model estimate, not a forecast";
  const alert = sc ? alertSeconds(sc.depth) : 0;

  const overlay = useCallback(
    (scale: MapScale, size: { w: number; h: number }) => (sc && impact ? <ScenarioLayer scale={scale} size={size} sc={sc} impact={impact} zones={zones} phase={phase} t={t} mode={mode} narrow={narrow} /> : null),
    [sc, impact, zones, phase, t, mode, narrow],
  );

  return (
    <>
      <StatusBar status={status} title={title} detail={detail} meta={phase === "idle" ? undefined : `+${Math.floor(t)} s`} label="Scenario status">
        {switcher}
      </StatusBar>

      <KpiStrip count={4}>
        <Kpi label="Rupture length" value={sc ? fmtInt(sc.ruptureKm) : "None"} unit={sc ? "km" : undefined} note="From the magnitude" />
        <Kpi label="Strong shaking" value={impact ? fmtCompact(impact.strongArea) : "None"} unit={impact ? "km²" : undefined} note="Area at MMI VI or more" tone={impact && impact.strongArea > 20000 ? "warn" : null} />
        <Kpi
          label="People in it"
          value={impact ? fmtCompact(strong) : "None"}
          note={impact ? `${((strong / PEOPLE_TOTAL) * 100).toFixed(0)}% of Californians` : "2020 Census"}
          tone={strong > 1e6 ? "bad" : strong > 0 ? "warn" : null}
        />
        <Kpi label="Energy" value={impact ? (impact.energy >= 1 ? `${impact.energy >= 10 ? fmtInt(impact.energy) : impact.energy.toFixed(1)}×` : `1/${fmtInt(1 / impact.energy)}`) : "None"} note="Compared with Northridge, 1994" />
      </KpiStrip>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-8" title="Epicentre map" subtitle={sc ? `Rupture ${fmtInt(sc.ruptureKm)} km, alert at ${alert.toFixed(0)} s` : "Click anywhere to drop an epicentre"}>
          <QuakeMap
            mode={mode}
            narrow={narrow}
            version={`${mode}-${narrow}`}
            shades={shades}
            label={sc ? `Map of California with the ${sc.fault ?? "scenario"} rupture and estimated shaking zones for an M${sc.mag.toFixed(1)} quake. Click to move the epicentre.` : "Map of California with its major faults. Click to drop an epicentre."}
            overlay={overlay}
            onPoint={onPoint}
            cardSide="left"
          >
            {phase !== "idle" && sc && (
              <div className="pointer-events-none absolute top-2 right-2 rounded-lg border border-line bg-surface/95 px-2.5 py-1.5 text-right sm:top-3 sm:right-3 sm:px-3 sm:py-2" role="status">
                <p className={cn(LABEL, "hidden sm:block")}>Since the quake</p>
                <p className="font-mono text-xl font-semibold text-ink tabular-nums sm:text-3xl">+{Math.floor(t)} s</p>
                <p className="text-[11px] text-muted sm:text-xs">{t >= alert ? `Alert at ${alert.toFixed(0)} s` : "Waiting for stations"}</p>
              </div>
            )}
            {!sc && <p className="pointer-events-none absolute top-3 left-3 rounded-lg border border-line bg-surface/95 px-3 py-2 text-sm text-ink">Click the map to drop an epicentre</p>}
          </QuakeMap>
          <MapLegend view="whatif" by="age" mode={mode} narrow={narrow} />
        </Panel>

        <Panel className="xl:col-span-4" title="Scenario" subtitle={`Waves play ${TIME_SCALE} times faster`}>
          <Builder mag={mag} preset={preset} sc={sc} phase={phase} onMag={onMag} onPreset={onPreset} onRun={onRun} onClear={onClear} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
        <Panel title="People by shaking level" subtitle="Model estimate, not a forecast">
          <div className="relative">
            <ImpactChart
              type="bar2d"
              label="Bar chart of how many Californians would feel each level of shaking, from the 2020 Census"
              className="h-[280px] w-full"
              version={chartVersion}
              build={() => peopleSource(impact, mode, narrow)}
              dataKey={`${dataKey}|${chartVersion}`}
            />
            {!impact && <Empty>Drop an epicentre to see who would feel it</Empty>}
          </div>
          <p className="mt-2 text-xs text-muted">People from the 2020 Census, where they live</p>
        </Panel>
        <Panel title="Warning time by city" subtitle="Model estimate, not a forecast">
          <div className="relative">
            <ImpactChart
              type="bar2d"
              label="Bar chart of the seconds of early warning the nearest cities would get before the S wave"
              className="h-[280px] w-full"
              version={chartVersion}
              build={() => warningSource(impact, mode, narrow)}
              dataKey={`${dataKey}|${chartVersion}`}
            />
            {!impact && <Empty>Drop an epicentre to see warning times</Empty>}
          </div>
          <p className="mt-2 text-xs text-muted">{impact ? `Alert at ${impact.alert.toFixed(0)} s, as ShakeAlert works` : "S-wave arrival minus alert time"}</p>
        </Panel>
        <Panel title="Wave arrival" subtitle="Model estimate, not a forecast">
          <div className="relative">
            <ImpactChart
              type="scatter"
              label="Scatter chart of P and S wave arrival time against distance, with the nearest cities marked"
              className="h-[280px] w-full"
              version={chartVersion}
              build={() => arrivalSource(sc, impact, mode, narrow)}
              dataKey={`${dataKey}|${chartVersion}`}
            />
            {!impact && <Empty>Drop an epicentre to see the waves</Empty>}
          </div>
          <ChartKey
            items={[
              { label: `P wave, ${V_P} km/s`, color: P_WAVE[mode], kind: "line" },
              { label: `S wave, ${V_S} km/s`, color: mode === "dark" ? "#ff6b9d" : "#d93a72", kind: "line" },
              { label: "City", color: INK[mode], kind: "dot" },
            ]}
          />
        </Panel>
      </div>

      <p className="text-xs text-dim">
        Shaking from Atkinson, Worden and Wald (2014). Rupture length from Wells and Coppersmith (1994). Historic quakes from USGS ComCat. People from the 2020 Census.
      </p>
    </>
  );
}
