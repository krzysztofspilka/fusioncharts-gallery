import styles from "./OutbreakArt.module.css";
import { smoothClosed, type Pt } from "./smooth";

/** The continents as smooth shapes, shaded like the map's per-100,000 colour range: [outline, fill, opacity]. */
const LAND: [d: string, fill: string, opacity: number][] = [
  [smoothClosed([[12, 26], [30, 15], [56, 13], [68, 20], [60, 32], [50, 44], [40, 50], [30, 42], [18, 36]]), "#8a6cff", 0.42],
  [smoothClosed([[48, 58], [62, 57], [70, 65], [64, 80], [56, 97], [50, 92], [47, 74]]), "#5b4ab8", 0.55],
  [smoothClosed([[84, 22], [96, 13], [111, 15], [110, 27], [98, 33], [87, 31]]), "#a28cff", 0.5],
  [smoothClosed([[86, 42], [104, 39], [117, 46], [115, 62], [105, 82], [97, 82], [91, 64], [84, 52]]), "#3f3870", 0.8],
  [smoothClosed([[114, 15], [140, 9], [170, 14], [178, 27], [164, 40], [152, 52], [137, 54], [124, 47], [114, 34]]), "#5b4ab8", 0.55],
  [smoothClosed([[150, 72], [166, 67], [179, 75], [173, 87], [157, 87], [148, 80]]), "#3f3870", 0.75],
];

const ORIGIN: Pt = [150, 38];
const HUB: Pt = [98, 22];

/** A travel link from one place to another, bowed upward. */
const link = (a: Pt, b: Pt, lift: number) => `M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - lift} ${b[0]} ${b[1]}`;

/** First cases leave the origin in amber; the variant leaves the European hub in teal. */
const ARCS: [d: string, color: string][] = [
  [link(ORIGIN, HUB, 16), "#f5a623"],
  [link(ORIGIN, [104, 60], 6), "#f5a623"],
  [link(ORIGIN, [164, 76], 8), "#f5a623"],
  [link(HUB, [40, 30], 14), "#5fdcc0"],
  [link(HUB, [58, 72], 10), "#5fdcc0"],
];

/** Case circles, [x, y, radius], biggest where the outbreak is oldest. */
const CIRCLES: [number, number, number][] = [
  [ORIGIN[0], ORIGIN[1], 9],
  [HUB[0], HUB[1], 7.5],
  [40, 30, 6.5],
  [104, 60, 4.5],
  [58, 72, 4],
  [164, 76, 3.5],
];

export function OutbreakArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {LAND.map(([d, fill, opacity], i) => (
        <path key={`l${i}`} d={d} fill={fill} fillOpacity={opacity} />
      ))}

      {ARCS.map(([d, color], i) => (
        <path key={`a${i}`} className={styles.arc} style={{ animationDelay: `${-i * 0.4}s` }} d={d} pathLength={100} fill="none" stroke={color} strokeOpacity="0.9" strokeWidth="1.2" strokeLinecap="round" />
      ))}

      {CIRCLES.map(([x, y, r], i) => (
        <circle
          key={`c${i}`}
          className={styles.bloom}
          style={{ animationDelay: `${-i * 0.4}s` }}
          cx={x}
          cy={y}
          r={r}
          fill="#ff5d6c"
          fillOpacity="0.35"
          stroke="#ff5d6c"
          strokeOpacity="0.95"
          strokeWidth="0.9"
        />
      ))}
      <circle className="dash-ripple" cx={ORIGIN[0]} cy={ORIGIN[1]} r="18" fill="none" stroke="#ff6b9d" strokeOpacity="0.6" strokeWidth="1" />
      <circle cx={HUB[0]} cy={HUB[1]} r="11" fill="none" stroke="#5fdcc0" strokeOpacity="0.7" strokeWidth="1" strokeDasharray="2.2 2" />
    </svg>
  );
}
