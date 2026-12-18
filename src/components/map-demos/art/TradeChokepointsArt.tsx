import styles from "./TradeChokepointsArt.module.css";
import { smoothClosed, smoothOpen, type Pt } from "./smooth";

/** Longitude and latitude to tile units, from the Atlantic to the China Sea. */
const P = (lon: number, lat: number): Pt => [4 + (lon + 22) * 1.25, 4 + (60 - lat)];
const at = (pts: [number, number][]) => pts.map(([lon, lat]) => P(lon, lat));

/** Europe and Asia as one shore, with the Red Sea and the Mediterranean left open. */
const EURASIA = smoothClosed(
  at([
    [-5.5, 37], [-10, 37.5], [-10, 43.5], [-2, 44], [-5, 48.5], [2, 51], [8, 54.5], [11, 58], [20, 56.5], [32, 60.5], [48, 57.5], [66, 61.5], [86, 58.5], [106, 61.5], [126, 58], [127, 50], [123, 40], [121, 30],
    [117, 23], [108, 20], [109, 12], [104, 7], [102, 2], [98, 9], [93, 17], [88, 22], [81, 15], [77, 8], [73, 19], [66, 25], [58, 24], [57, 19], [51, 15],
    [44.5, 14], [41, 20], [36.5, 27], [35, 32], [36, 37], [27, 41], [14, 43], [4, 43], [-1, 39.5],
  ]),
  0.85,
);

const AFRICA = smoothClosed(
  at([
    [-17, 21], [-10, 31], [0, 35], [10, 35], [20, 31], [31, 31], [34, 24], [40, 15], [43, 11], [51, 11], [42, -2], [40, -15], [33, -27], [20, -35],
    [13, -18], [9, 0], [-8, 5], [-16, 13],
  ]),
  0.85,
);

const SHANGHAI = P(121.5, 31);
const ROTTERDAM = P(4.3, 52.5);

/** The Suez route from Shanghai to Rotterdam. */
const NORMAL = smoothOpen(
  at([
    [121.5, 31], [116, 18], [106, 4], [92, 5], [80, 4], [64, 10], [50, 12.5], [43.4, 12.6], [38.5, 20], [33.5, 28.5], [32, 33], [20, 35], [5, 38.6], [-6, 36.3],
    [-12, 40], [-9, 47.5], [4.3, 52.5],
  ]),
);

/** The same voyage round the Cape of Good Hope. */
const DETOUR = smoothOpen(
  at([
    [121.5, 31], [116, 18], [106, 4], [92, 5], [80, 4], [62, -6], [46, -24], [32, -36], [18, -38], [6, -26], [-4, -6], [-18, 10], [-21, 27], [-14, 40],
    [-9, 47.5], [4.3, 52.5],
  ]),
);

const SUEZ = P(32.4, 30.5);
const BAB = P(43.4, 12.6);
const CAPE = P(18, -38);

export function TradeChokepointsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <g fill="#5b8def" fillOpacity="0.16" stroke="#5b8def" strokeOpacity="0.3" strokeWidth="0.6">
        <path d={EURASIA} />
        <path d={AFRICA} />
      </g>

      {/* The warning area off Bab el-Mandeb. */}
      <ellipse className={styles.zone} cx={BAB[0] + 3} cy={BAB[1] - 0.5} rx="11" ry="6.5" transform={`rotate(-12 ${BAB[0] + 3} ${BAB[1] - 0.5})`} fill="#ff5d6c" fillOpacity="0.16" stroke="#ff5d6c" strokeOpacity="0.85" strokeWidth="0.9" strokeDasharray="2.5 2" />

      <path className={styles.normal} d={NORMAL} fill="none" stroke="#b9a8ff" strokeWidth="1.8" strokeLinecap="round" />
      <path className={styles.detour} d={DETOUR} pathLength={100} fill="none" stroke="#f5a623" strokeOpacity="0.95" strokeWidth="1.8" strokeLinecap="round" />

      {/* One ship: through Suez first, then round Africa. */}
      <path className={styles.shipBefore} d={NORMAL} pathLength={100} fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
      <path className={styles.shipAfter} d={DETOUR} pathLength={100} fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />

      <g stroke="#0c0b14" strokeWidth="1.2">
        <circle className={styles.closing} cx={SUEZ[0]} cy={SUEZ[1]} r="3.4" fill="#ff5d6c" />
        <circle className={styles.closing} cx={BAB[0]} cy={BAB[1]} r="3.4" fill="#ff5d6c" />
        <circle className={styles.cape} cx={CAPE[0]} cy={CAPE[1]} r="3.2" fill="#f5a623" />
      </g>

      <circle cx={SHANGHAI[0]} cy={SHANGHAI[1]} r="2.4" fill="#e8ebf2" />
      <circle cx={ROTTERDAM[0]} cy={ROTTERDAM[1]} r="2.4" fill="#e8ebf2" />
    </svg>
  );
}
