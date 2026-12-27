import type { CSSProperties, ReactNode } from "react";
import { EUROPE, US, WORLD } from "./geo";
import styles from "./kit.module.css";

/**
 * The parts every map tile is drawn with, so the 18 tiles read as one family with the dashboard tiles: the same dark
 * panel, hairline outlines, a few accents and motion only on hover. Geography comes from `geo.ts`, which
 * `scripts/map-tile-geo.mjs` writes.
 */

/** The dark panel behind every tile, in both site themes. */
export const INK = "#0b0d12";

/** The accents. The first two draw the land and its coasts, and each picture has them in a color of its own: `artTone`. */
export const C = {
  lavender: "var(--map-line, #b9a8ff)",
  violet: "var(--map-land, #8a6cff)",
  teal: "#5fdcc0",
  green: "#3dd68c",
  amber: "#f5a623",
  pink: "#ff6b9d",
  blue: "#5b8def",
  yellow: "#f7d046",
  grey: "#8b93a7",
} as const;

export type Pt = readonly [number, number];

/**
 * Rounds a computed number to hundredths. Math.sin and its kin can differ in the last digit between the build's
 * Node and the reader's browser, and an island must hydrate to exactly the HTML the build wrote.
 */
export const fix = (n: number) => Math.round(n * 100) / 100;

/** The 192 by 112 canvas that every map and dashboard tile draws on. */
export function Art({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 192 112" className={`${styles.art} ${className ?? ""}`} aria-hidden="true">
      {children}
    </svg>
  );
}

/**
 * Land: a faint fill under a hairline coast. `dim` quiets a neighbour, `level` deepens the fill with data, and
 * `k` undoes a group's scale, so a scaled map keeps the same line weight as every other tile.
 */
export function Land({ d, k = 1, dim = false, level }: { d: string; k?: number; dim?: boolean; level?: number }) {
  return <path d={d} fill={C.violet} fillOpacity={level ?? (dim ? 0.035 : 0.08)} stroke={C.lavender} strokeOpacity={dim ? 0.26 : 0.46} strokeWidth={0.5 * k} strokeLinejoin="round" />;
}

/** A region shaded with data, such as a choropleth state. Its outline is the panel colour, so neighbours stay apart. */
export function Region({ d, color, level, k = 1, className, style }: { d: string; color: string; level: number; k?: number; className?: string; style?: CSSProperties }) {
  return <path className={className} style={style} d={d} fill={color} fillOpacity={level} stroke={INK} strokeWidth={0.45 * k} strokeLinejoin="round" />;
}

/** A place on the world map, from longitude and latitude. The world frame is equirectangular, so this is exact. */
function lonLat(lon: number, lat: number): Pt {
  return [WORLD.origin[0] + lon * WORLD.scale[0], WORLD.origin[1] - lat * WORLD.scale[1]];
}

export type Continent = keyof typeof WORLD.continents;

/**
 * The world without Antarctica: a 30° graticule, the continents and, if asked, the borders. `y` moves it down, and
 * `shade` fills continents with data instead of the quiet land tone.
 */
export function WorldMap({ y = 0, borders = false, shade, children }: { y?: number; borders?: boolean; shade?: Partial<Record<Continent, number>>; children?: ReactNode }) {
  const meridians = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => lonLat(lon, 0)[0]);
  const parallels = [60, 30, 0, -30].map((lat) => lonLat(0, lat)[1]);
  return (
    <g transform={y ? `translate(0 ${y})` : undefined}>
      <g stroke="#ffffff" strokeOpacity="0.05" strokeWidth="0.4">
        {meridians.map((x) => (
          <line key={`m${x}`} x1={x} x2={x} y1={WORLD.top} y2={WORLD.bottom} />
        ))}
        {parallels.map((py) => (
          <line key={`p${py}`} x1={WORLD.left} x2={WORLD.right} y1={py} y2={py} strokeOpacity={py === WORLD.origin[1] ? 0.09 : undefined} />
        ))}
      </g>
      {(Object.entries(WORLD.continents) as [Continent, string][]).map(([id, d]) => (
        <Land key={id} d={d} level={shade?.[id]} />
      ))}
      {/* Internal borders, quieter than the coast. */}
      {borders && <path d={WORLD.borders} fill="none" stroke={C.lavender} strokeOpacity="0.17" strokeWidth="0.35" strokeLinejoin="round" />}
      {children}
    </g>
  );
}

export type EuropeCode = keyof typeof EUROPE.countries;

/**
 * Europe at `x`, `y`, cut to its box with the cut edges faded out. Countries in `shade` take a colour and a level.
 * Children draw in the box's own units, where `EUROPE.at` places things.
 */
export function EuropeMap({ id, x, y, shade = {}, children }: { id: string; x: number; y: number; shade?: Partial<Record<EuropeCode, readonly [string, number]>>; children?: ReactNode }) {
  const fade = (axis: "x" | "y", from: number) => (
    <linearGradient id={`${id}-${axis}`} x1="0" y1="0" x2={axis === "x" ? 1 : 0} y2={axis === "y" ? 1 : 0}>
      <stop offset={from} stopColor="#ffffff" />
      <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
    </linearGradient>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect width={EUROPE.w} height={EUROPE.h} />
        </clipPath>
        {fade("x", 0.84)}
        {fade("y", 0.86)}
        <mask id={`${id}-mx`} maskUnits="userSpaceOnUse" x="0" y="0" width={EUROPE.w} height={EUROPE.h}>
          <rect width={EUROPE.w} height={EUROPE.h} fill={`url(#${id}-x)`} />
        </mask>
        <mask id={`${id}-my`} maskUnits="userSpaceOnUse" x="0" y="0" width={EUROPE.w} height={EUROPE.h}>
          <rect width={EUROPE.w} height={EUROPE.h} fill={`url(#${id}-y)`} />
        </mask>
      </defs>
      <g clipPath={`url(#${id}-clip)`} mask={`url(#${id}-mx)`}>
        <g mask={`url(#${id}-my)`}>
          {Object.entries(EUROPE.countries).map(([code, d]) => (
            <Land key={code} d={d} />
          ))}
          {(Object.entries(shade) as [EuropeCode, readonly [string, number]][]).map(([code, [color, level]]) => (
            <Region key={code} d={EUROPE.countries[code]} color={color} level={level} />
          ))}
        </g>
      </g>
      {children}
    </g>
  );
}

export type StateCode = keyof typeof US.states;

/**
 * The lower 48 at `x`, `y`, scaled by `s`. `fill` gives a state its colour and level; the rest are quiet land.
 * Children draw in the map's own units, where `US.at` places things, with line weights divided by `s`.
 */
export function UsMap({ x, y, s, fill, children }: { x: number; y: number; s: number; fill?: (state: StateCode) => { color: string; level: number; className?: string; style?: CSSProperties } | undefined; children?: ReactNode }) {
  const k = 1 / s;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {(Object.entries(US.states) as [StateCode, string][]).map(([code, d]) => {
        const f = fill?.(code);
        return f ? <Region key={code} d={d} color={f.color} level={f.level} k={k} className={f.className} style={f.style} /> : <Land key={code} d={d} k={k} />;
      })}
      {children}
    </g>
  );
}

/** A framed inset, like the panels of the dashboard tiles. */
export function Panel({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect x={x} y={y} width={w} height={h} rx="3.5" fill="#ffffff" fillOpacity="0.035" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.8" />;
}

/** A marker: a filled dot with a hairline of panel colour, so it stands off whatever lies under it. */
export function Dot({ at, r = 2, color }: { at: Pt; r?: number; color: string }) {
  return <circle cx={at[0]} cy={at[1]} r={r} fill={color} stroke={INK} strokeWidth="0.8" />;
}

/** A hollow marker, for places that are closed, still to come or quiet. */
export function Ring({ at, r = 1.8, color, opacity = 1 }: { at: Pt; r?: number; color: string; opacity?: number }) {
  return <circle cx={at[0]} cy={at[1]} r={r} fill={INK} stroke={color} strokeOpacity={opacity} strokeWidth="0.9" />;
}

/** A ring that grows and fades from a place while the tile is hovered. */
export function Ripple({ at, r = 8, color, seconds = 2.8, delay = 0 }: { at: Pt; r?: number; color: string; seconds?: number; delay?: number }) {
  return (
    <circle
      className="dash-ripple"
      style={{ animationDuration: `${seconds}s`, animationDelay: `${-delay}s` }}
      cx={at[0]}
      cy={at[1]}
      r={r}
      fill="none"
      stroke={color}
      strokeOpacity="0.7"
      strokeWidth="0.8"
    />
  );
}

/**
 * Something travelling along a path, such as a plane or a ship: a dot, or a short streak when `length` is set.
 * `at` is where it rests while the tile is still, from 0 to 100 along the path.
 */
export function Mover({ d, color, at, seconds, size = 2.2, length = 0 }: { d: string; color: string; at: number; seconds: number; size?: number; length?: number }) {
  return (
    <path
      className="dash-pass"
      style={{ strokeDasharray: `${length || 0.01} ${100 - (length || 0.01)}`, strokeDashoffset: -at, animationDuration: `${seconds}s`, animationDelay: `${-(at / 100) * seconds}s` }}
      d={d}
      pathLength={100}
      fill="none"
      stroke={color}
      strokeWidth={size}
      strokeLinecap="round"
    />
  );
}

/** A gentle curve from `a` to `b`, bowed `lift` units to the left of the direction of travel. */
export function arc(a: Pt, b: Pt, lift: number): string {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy) || 1;
  const c = [(a[0] + b[0]) / 2 + (dy / len) * lift, (a[1] + b[1]) / 2 - (dx / len) * lift];
  return `M${a[0]} ${a[1]}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0]} ${b[1]}`;
}

/** A soft fade at the left and right edges, for strips that scroll under the map. Use as `mask="url(#id)"`. */
export function EdgeFade({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.12" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="0.88" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="192" height="112">
        <rect width="192" height="112" fill={`url(#${id}-g)`} />
      </mask>
    </>
  );
}

/** Small square cells, as weather radar and air-quality models draw a field. */
export function Cells({ cells, size, gap = 0.6 }: { cells: { x: number; y: number; color: string; level: number; delay?: number }[]; size: number; gap?: number }) {
  return (
    <>
      {cells.map((c) => (
        <rect
          key={`${c.x}-${c.y}`}
          className={c.delay === undefined ? undefined : "dash-blink"}
          style={c.delay === undefined ? undefined : { animationDuration: "3.2s", animationDelay: `${-c.delay}s` }}
          x={c.x}
          y={c.y}
          width={size - gap}
          height={size - gap}
          rx="0.4"
          fill={c.color}
          fillOpacity={c.level}
        />
      ))}
    </>
  );
}

/** Text in the tiles' one small, quiet style. */
export function Label({ x, y, children, anchor = "start", color = C.grey }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; color?: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill={color} fontSize="5.5" fontFamily="ui-monospace, monospace">
      {children}
    </text>
  );
}

/** The CSS for something that travels along `d` with `offset-path`, resting `at` percent along it. */
export function travel(d: string, at: number, seconds: number): { className: string; style: CSSProperties } {
  return { className: styles.travel, style: { offsetPath: `path("${d}")`, offsetDistance: `${at}%`, animationDuration: `${seconds}s`, animationDelay: `${-(at / 100) * seconds}s` } };
}
