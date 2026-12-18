import styles from "./HurricaneTrackerArt.module.css";
import { smoothClosed, smoothOpen, type Pt } from "./smooth";

/** The Gulf coast from Texas round to Florida's Atlantic side; land lies above it. */
const COAST: Pt[] = [
  [-6, 30],
  [14, 33],
  [32, 38],
  [46, 45],
  [58, 44],
  [70, 37],
  [86, 35],
  [104, 37],
  [118, 43],
  [126, 56],
  [132, 74],
  [140, 92],
  [148, 96],
  [153, 84],
  [153, 62],
  [156, 40],
  [164, 18],
  [174, -6],
];

const COAST_PATH = smoothOpen(COAST);
const LAND = `${COAST_PATH}L-6 -6Z`;

/** One stretch of the coast, drawn on the same curve as the whole coast. */
function stretch(from: number, to: number): string {
  const at = (i: number) => COAST[Math.max(0, Math.min(COAST.length - 1, i))];
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(COAST[from][0])} ${f(COAST[from][1])}`;
  for (let i = from; i < to; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Tropical storm warnings either side of the hurricane warning, where the cone meets the coast. */
const WATCH = [stretch(1, 3), stretch(5, 7)];
const WARNING = stretch(3, 5);

const STORM: Pt = [104, 88];
const LANDFALL: Pt = [58, 42];
/** Where the storm has been, oldest first. */
const PAST: Pt[] = [
  [150, 114],
  [138, 106],
  [126, 99],
  [115, 93],
];

/** The cone of uncertainty: narrow at the storm, wide by landfall, rounded at the far end. */
const CONE = (() => {
  const dx = LANDFALL[0] - STORM[0];
  const dy = LANDFALL[1] - STORM[1];
  const len = Math.hypot(dx, dy);
  const u: Pt = [dx / len, dy / len];
  const n: Pt = [-u[1], u[0]];
  const along = (t: number, w: number): Pt => [STORM[0] + dx * t + n[0] * w, STORM[1] + dy * t + n[1] * w];
  const halves = [3, 6, 10, 14];
  const left = halves.map((w, i) => along(i / 3, w));
  const right = halves.map((w, i) => along(i / 3, -w)).reverse();
  const tip: Pt = [LANDFALL[0] + u[0] * 12, LANDFALL[1] + u[1] * 12];
  const cap1: Pt = [LANDFALL[0] + u[0] * 9 + n[0] * 9, LANDFALL[1] + u[1] * 9 + n[1] * 9];
  const cap2: Pt = [LANDFALL[0] + u[0] * 9 - n[0] * 9, LANDFALL[1] + u[1] * 9 - n[1] * 9];
  return smoothClosed([...left, cap1, tip, cap2, ...right, [STORM[0] - u[0] * 3, STORM[1] - u[1] * 3]], 0.9);
})();

/** Forecast positions between the storm and landfall. */
const FORECAST: Pt[] = [1 / 3, 2 / 3, 1].map((t) => [STORM[0] + (LANDFALL[0] - STORM[0]) * t, STORM[1] + (LANDFALL[1] - STORM[1]) * t]);

/** One curved arm of the storm symbol. */
const ARM = "M0 -8.5C4.5 -8.5 8 -5 8 0L4.4 0C4.4 -2.6 2.6 -4.6 0 -4.6Z";

export function HurricaneTrackerArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hurricane-tracker-land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a6cff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0.26" />
        </linearGradient>
        <linearGradient id="hurricane-tracker-edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#ffffff" />
        </linearGradient>
        <mask id="hurricane-tracker-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="192" height="112">
          <rect width="192" height="112" fill="url(#hurricane-tracker-edge)" />
        </mask>
      </defs>

      {/* Land fades out towards the tile's edges, so it reads as a coast rather than a box. */}
      <g mask="url(#hurricane-tracker-fade)">
        <path d={LAND} fill="url(#hurricane-tracker-land)" />
        <path d={COAST_PATH} fill="none" stroke="#b9a8ff" strokeOpacity="0.45" strokeWidth="0.9" />
      </g>
      {WATCH.map((d) => (
        <path key={d} d={d} fill="none" stroke="#5b8def" strokeWidth="2.6" strokeLinecap="round" />
      ))}
      <path d={WARNING} className="dash-flip" fill="none" stroke="#ff5d6c" strokeWidth="2.8" strokeLinecap="round" />

      {/* The track so far. */}
      <path d={smoothOpen([...PAST, STORM])} fill="none" stroke="#e8ebf2" strokeOpacity="0.4" strokeWidth="1" />
      {PAST.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill="#5fdcc0" />
      ))}

      {/* The forecast swings with each advisory and settles on landfall. */}
      <g className={styles.swing}>
        <path d={CONE} fill="#e8ebf2" fillOpacity="0.1" stroke="#e8ebf2" strokeOpacity="0.55" strokeWidth="0.9" />
        <path d={`M${STORM[0]} ${STORM[1]}L${LANDFALL[0]} ${LANDFALL[1]}`} fill="none" stroke="#e8ebf2" strokeOpacity="0.75" strokeWidth="1" strokeDasharray="2.5 2" />
        {FORECAST.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 2 ? 3.4 : 2.8} fill={i === 2 ? "#f5a623" : "#b9a8ff"} stroke="#0c0b14" strokeWidth="0.8" />
        ))}
      </g>

      <circle cx={STORM[0]} cy={STORM[1]} r="15" fill="#5fdcc0" fillOpacity="0.06" stroke="#5fdcc0" strokeOpacity="0.6" strokeWidth="0.8" strokeDasharray="2 1.6" />
      <g transform={`translate(${STORM[0]} ${STORM[1]})`}>
        <g className={styles.spin}>
          <circle r="8.5" fill="none" />
          <path d={ARM} fill="#ff6b9d" />
          <path d={ARM} fill="#ff6b9d" transform="rotate(180)" />
          <circle r="3.2" fill="#ff6b9d" stroke="#0c0b14" strokeWidth="0.8" />
        </g>
      </g>
    </svg>
  );
}
