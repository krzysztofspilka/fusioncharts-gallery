import type { CSSProperties } from "react";
import styles from "./TaxiArt.module.css";

/** A small hexagon city: the same pointy-top zones the dashboard map uses. */
const R = 8;
const W = Math.sqrt(3) * R;
const HOT = { col: 8, row: 3 };

interface Cell {
  key: string;
  cx: number;
  cy: number;
  /** 0 to 3 calm steps, 4 watch, 5 critical. */
  level: number;
}

const centre = (col: number, row: number) => ({ cx: 14 + col * W + (row % 2 ? W / 2 : 0), cy: 15 + row * 1.5 * R });
const hot = centre(HOT.col, HOT.row);

const CELLS: Cell[] = [];
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 12; col++) {
    const { cx, cy } = centre(col, row);
    const dx = (cx - 92) / 84;
    const dy = (cy - 52) / 42;
    const wobble = 1 + 0.08 * Math.sin(3 * Math.atan2(dy, dx) + 0.6);
    const rho = Math.hypot(dx, dy) / wobble;
    if (rho > 1) continue;
    const toHot = Math.hypot(cx - hot.cx, cy - hot.cy);
    const level = toHot < 1 ? 5 : toHot < W + 1 && cx < hot.cx + 1 ? 4 : rho < 0.3 ? 3 : rho < 0.5 ? 2 : rho < 0.75 ? 1 : 0;
    CELLS.push({ key: `${col}-${row}`, cx, cy, level });
  }
}

const hexPath = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = ((90 + 60 * k) * Math.PI) / 180;
    return `${k ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy - r * Math.sin(a)).toFixed(2)}`;
  }).join(" ") + "Z";

const FILL = ["#b9a8ff", "#b9a8ff", "#b9a8ff", "#b9a8ff", "#f5a623", "#ff6b9d"];
const ALPHA = [0.07, 0.12, 0.19, 0.28, 0.75, 0.9];

/** Free cars: where they sit and how far they drift towards the busy zone. */
const FREE: [number, number, number][] = [
  [52, 34, -0.2],
  [70, 60, -1.4],
  [98, 30, -0.7],
  [104, 72, -2.1],
  [142, 36, -1.1],
  [150, 66, -0.4],
  [84, 46, -2.6],
  [118, 80, -1.8],
];

/** Cars on a trip, heading away from the arena. */
const TRIPS: [number, number, number, number][] = [
  [118, 50, -26, -10],
  [124, 60, -18, 14],
  [114, 44, 16, -16],
];

/** Pickups on their way in. */
const PICKUPS: [number, number][] = [
  [44, 58],
  [76, 82],
  [160, 50],
];

export function TaxiArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="taxi-fleet-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6b9d" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff6b9d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {CELLS.map((c) => (
        <path
          key={c.key}
          d={hexPath(c.cx, c.cy, R - 0.9)}
          fill={FILL[c.level]}
          fillOpacity={ALPHA[c.level]}
          className={c.level === 5 ? styles.hot : undefined}
        />
      ))}

      <circle cx={hot.cx} cy={hot.cy} r="24" fill="url(#taxi-fleet-glow)" />
      <circle className={styles.ring} cx={hot.cx} cy={hot.cy} r="11" fill="none" stroke="#ff6b9d" strokeOpacity="0.6" strokeWidth="1" />
      {/* The Critical octagon on the busy zone, as on the dashboard map. */}
      <path d={`M${hot.cx - 1.4} ${hot.cy - 3.4}h2.8l2 2v2.8l-2 2h-2.8l-2-2v-2.8Z`} fill="#0c0b14" />

      {FREE.map(([x, y, delay]) => {
        const dx = (hot.cx - x) * 0.22;
        const dy = (hot.cy - y) * 0.22;
        return (
          <circle
            key={`f${x}-${y}`}
            className={styles.car}
            style={{ "--dx": `${dx.toFixed(1)}px`, "--dy": `${dy.toFixed(1)}px`, animationDelay: `${delay}s` } as CSSProperties}
            cx={x}
            cy={y}
            r="1.8"
            fill="#5fdcc0"
          />
        );
      })}
      {TRIPS.map(([x, y, dx, dy], i) => (
        <path
          key={`t${x}-${y}`}
          className={styles.trip}
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, animationDelay: `${-1.3 * i}s` } as CSSProperties}
          d={`M${x} ${y - 2.4}L${x + 2.4} ${y}L${x} ${y + 2.4}L${x - 2.4} ${y}Z`}
          fill="#b9a8ff"
        />
      ))}
      {PICKUPS.map(([x, y]) => (
        <path key={`p${x}-${y}`} d={`M${x} ${y - 2.4}L${x + 2.3} ${y + 1.6}H${x - 2.3}Z`} fill="#5b8def" />
      ))}
    </svg>
  );
}
