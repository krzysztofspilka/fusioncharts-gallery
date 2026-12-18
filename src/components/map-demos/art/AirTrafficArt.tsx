import styles from "./AirTrafficArt.module.css";
import { smoothClosed, type Pt } from "./smooth";

/** Europe in six smooth shapes, from Ireland in the west to Italy in the south. */
const LAND = (
  [
    [[27, 31], [35, 28], [39, 35], [35, 42], [28, 40]],
    [[44, 15], [52, 13], [56, 24], [58, 37], [53, 45], [44, 46], [46, 36], [42, 26]],
    [[84, 32], [88, 17], [100, 7], [118, 5], [123, 13], [112, 21], [104, 33], [95, 41], [87, 41]],
    [[58, 53], [68, 46], [86, 44], [104, 44], [126, 40], [152, 42], [168, 50], [162, 63], [140, 67], [122, 69], [104, 71], [90, 70], [78, 76], [66, 74], [60, 64]],
    [[24, 75], [42, 69], [58, 73], [60, 85], [50, 98], [34, 102], [22, 96], [20, 84]],
    [[100, 71], [108, 72], [115, 82], [123, 93], [118, 99], [110, 91], [102, 80]],
  ] as Pt[][]
).map((p) => smoothClosed(p));

const LONDON: Pt = [50, 35];
const MADRID: Pt = [40, 86];
const PARIS: Pt = [69, 57];
const MUNICH: Pt = [103, 63];
const ROME: Pt = [112, 86];
const STOCKHOLM: Pt = [108, 22];

const arc = (a: Pt, b: Pt, lift: number) => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  return `M${a[0]} ${a[1]} Q${(mx + (dy / len) * lift).toFixed(1)} ${(my - (dx / len) * lift).toFixed(1)} ${b[0]} ${b[1]}`;
};

/** Routes with a plane on each: [path, where the plane sits when still (0 to 1), seconds a flight takes]. */
const ROUTES: [d: string, at: number, seconds: number][] = [
  [arc(MADRID, LONDON, 14), 0.55, 4.4],
  [arc(LONDON, STOCKHOLM, 12), 0.4, 5.2],
  [arc(MADRID, ROME, -12), 0.62, 4.8],
  [arc(PARIS, MUNICH, 6), 0.5, 3.6],
];

// A plane pointing along +x, so offset-rotate turns it with its route.
const PLANE = "M5 0C5 -0.5 2.5 -0.8 1.5 -0.8L-1 -4.6L-2 -4.6L-0.6 -0.8L-3.2 -0.7L-4.4 -2.2L-5 -2.2L-4.4 0L-5 2.2L-4.4 2.2L-3.2 0.7L-0.6 0.8L-2 4.6L-1 4.6L1.5 0.8C2.5 0.8 5 0.5 5 0Z";

/** The thunderstorm cell over Munich: an outer band and a stronger core. */
const STORM_OUTER = smoothClosed([[90, 60], [98, 53], [111, 52], [118, 57], [114, 66], [103, 70], [93, 67]]);
const STORM_CORE = smoothClosed([[97, 60], [104, 56], [111, 58], [109, 64], [101, 65]]);

export function AirTrafficArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {LAND.map((d, i) => (
        <path key={`l${i}`} d={d} fill="#8a6cff" fillOpacity="0.17" stroke="#b9a8ff" strokeOpacity="0.24" strokeWidth="0.6" />
      ))}

      {ROUTES.map(([d], i) => (
        <path key={`r${i}`} d={d} fill="none" stroke="#5fdcc0" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
      ))}

      {/* Storm over Munich, with aircraft holding in a ring around the airport. */}
      <g className="dash-pulse" style={{ animationDuration: "3.2s" }}>
        <path d={STORM_OUTER} fill="#ff6b9d" fillOpacity="0.16" stroke="#ff6b9d" strokeOpacity="0.55" strokeWidth="0.7" />
        <path d={STORM_CORE} fill="#ff6b9d" fillOpacity="0.4" />
      </g>
      <circle cx={MUNICH[0]} cy={MUNICH[1]} r="11" fill="none" stroke="#f5a623" strokeOpacity="0.75" strokeWidth="0.8" strokeDasharray="2 2" />
      <g className={styles.hold}>
        <path d={PLANE} fill="#f5a623" transform={`translate(${MUNICH[0]} ${MUNICH[1] - 11}) scale(0.75)`} />
        <path d={PLANE} fill="#f5a623" transform={`translate(${MUNICH[0]} ${MUNICH[1] + 11}) rotate(180) scale(0.75)`} />
      </g>

      {[LONDON, MADRID, PARIS, ROME, STOCKHOLM].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" fill="#5fdcc0" stroke="#0c0b14" strokeWidth="0.8" />
      ))}
      <circle cx={MUNICH[0]} cy={MUNICH[1]} r="3" fill="#ff6b9d" stroke="#0c0b14" strokeWidth="0.8" />

      {ROUTES.map(([d, at, seconds], i) => (
        <path
          key={`p${i}`}
          d={PLANE}
          fill="#f4f1ff"
          className={styles.plane}
          style={{ offsetPath: `path("${d}")`, offsetDistance: `${at * 100}%`, animationDuration: `${seconds}s`, animationDelay: `${(-at * seconds).toFixed(2)}s` }}
        />
      ))}
    </svg>
  );
}
