import type { CSSProperties, ReactNode } from "react";
import { WORLD } from "./geo";
import styles from "./kit.module.css";

/*
 * The parts every map tile is drawn with. A tile shows one idea: soft land from edge to edge, and one or two bold shapes
 * on it. No side panels, legends, hairlines or small text, which a tile is too small to read. Geography comes from
 * `geo.ts`, which `scripts/map-tile-geo.mjs` writes.
 */

/** The ground of the picture: a breath of its tile's color, light or dark with the site's theme. */
export const GROUND = "var(--map-ground)";

/** The accents. `land` is the color of the picture's own tile: see `artTone`. */
export const C = {
  land: "var(--map-land, #8a6cff)",
  /** A line in the tile's own color. */
  line: "var(--map-stroke)",
  teal: "#2fd4b4",
  green: "#3dd68c",
  amber: "#f5a623",
  coral: "#ff7a59",
  pink: "#ff6b9d",
  blue: "#5b9bff",
  violet: "#9b7dff",
  yellow: "#f7d046",
  /** For what must stand out most: near black on a light page, white on a dark one. */
  mark: "var(--map-mark)",
} as const;

export type Pt = readonly [number, number];

/** The 192 by 112 canvas of a tile, which fills it from edge to edge. */
export function Art({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 192 112" preserveAspectRatio="xMidYMid slice" className={`${styles.art} ${className ?? ""}`} aria-hidden="true">
      <rect width="192" height="112" fill={GROUND} />
      {children}
    </svg>
  );
}

/** Land as one flat, quiet shape. */
export function Land({ d, color = C.land, level = 0.34 }: { d: string; color?: string; level?: number }) {
  return <path d={d} fill={color} fillOpacity={level} />;
}

export type Continent = keyof typeof WORLD.continents;

/** The world without Antarctica. `shade` gives a continent a tone of its own. */
export function WorldMap({ shade, level }: { shade?: Partial<Record<Continent, number>>; level?: number }) {
  return (Object.entries(WORLD.continents) as [Continent, string][]).map(([id, d]) => <Land key={id} d={d} level={shade?.[id] ?? level} />);
}

/** A region filled with data. Its outline is the ground's color, so neighbors stay apart. */
export function Region({ d, color, level = 0.9 }: { d: string; color: string; level?: number }) {
  return <path d={d} fill={color} fillOpacity={level} stroke={GROUND} strokeWidth="0.7" strokeLinejoin="round" />;
}

/** A bold line, such as a route. */
export function Route({ d, color, width = 2.6, dash }: { d: string; color: string; width?: number; dash?: string }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" />;
}

/** A place: a dot with a ring of the ground's color, so it stands off whatever lies under it. */
export function Dot({ at, r = 3.6, color }: { at: Pt; r?: number; color: string }) {
  return <circle cx={at[0]} cy={at[1]} r={r} fill={color} stroke={GROUND} strokeWidth="1.6" />;
}

/** A soft circle, for the size of a value or the reach of an event. */
export function Halo({ at, r, color, level = 0.3 }: { at: Pt; r: number; color: string; level?: number }) {
  return <circle cx={at[0]} cy={at[1]} r={r} fill={color} fillOpacity={level} />;
}

/** A ring that grows and fades from a place while the tile is hovered. It is not there while the tile is still. */
export function Ripple({ at, r = 12, color, delay = 0 }: { at: Pt; r?: number; color: string; delay?: number }) {
  return <circle className={styles.ripple} style={{ animationDelay: `${-delay}s` }} cx={at[0]} cy={at[1]} r={r} fill="none" stroke={color} strokeWidth="1.4" />;
}

/** A curve from `a` to `b`, bowed `lift` units to the left of the direction of travel. */
export function arc(a: Pt, b: Pt, lift: number): string {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy) || 1;
  const c = [(a[0] + b[0]) / 2 + (dy / len) * lift, (a[1] + b[1]) / 2 - (dx / len) * lift];
  return `M${a[0]} ${a[1]}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0]} ${b[1]}`;
}

/** The style of something that travels along `d` while the tile is hovered, resting `at` percent along it. */
export function travel(d: string, at: number, seconds: number, turn = false): { className: string; style: CSSProperties } {
  return {
    className: styles.travel,
    style: { offsetPath: `path("${d}")`, offsetDistance: `${at}%`, offsetRotate: turn ? "auto" : "0deg", animationDuration: `${seconds}s`, animationDelay: `${-(at / 100) * seconds}s` },
  };
}
