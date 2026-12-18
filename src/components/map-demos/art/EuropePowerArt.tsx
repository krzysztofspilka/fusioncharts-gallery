import styles from "./EuropePowerArt.module.css";
import { smoothClosed, type Pt } from "./smooth";

const CLEAN = "#3dd68c";
const MID = "#ffd166";
const FOSSIL = "#f5a623";
const COAL = "#d9653b";

/** Widens the sketch a little so Europe fills the tile. */
const wide = ([x, y]: Pt): Pt => [14 + (x - 20) * 1.15, y];

/** A handful of countries and regions as smooth shapes, coloured by how clean their power is. */
const LAND: [points: Pt[], fill: string][] = [
  [[[22, 42], [29, 37], [34, 42], [32, 50], [25, 52], [20, 47]], CLEAN],
  [[[40, 22], [47, 15], [53, 24], [56, 37], [53, 50], [43, 53], [45, 42], [38, 32]], CLEAN],
  [[[72, 40], [71, 29], [79, 16], [93, 6], [109, 2], [117, 8], [109, 18], [104, 31], [96, 41], [84, 44]], CLEAN],
  [[[50, 58], [61, 52], [74, 54], [80, 62], [78, 76], [70, 84], [56, 84], [47, 77], [44, 66]], CLEAN],
  [[[28, 85], [44, 82], [57, 86], [58, 96], [50, 108], [34, 110], [23, 104], [22, 92]], MID],
  [[[105, 47], [122, 42], [135, 48], [133, 62], [117, 66], [105, 62]], COAL],
  [[[85, 74], [94, 72], [100, 80], [108, 90], [115, 100], [108, 104], [98, 93], [88, 84]], FOSSIL],
  [[[106, 66], [124, 65], [140, 71], [138, 86], [125, 94], [113, 90], [107, 79]], MID],
];

/** Germany: coal-heavy on a calm evening, clean once the wind arrives. */
const GERMANY = smoothClosed(([[78, 50], [84, 44], [97, 42], [105, 48], [104, 62], [96, 70], [83, 70], [79, 62]] as Pt[]).map(wide));

const C: Record<string, Pt> = Object.fromEntries(
  Object.entries({ FR: [63, 69], GB: [48, 37], NO: [95, 22], DE: [91, 57], PL: [120, 54], IT: [98, 86] } as Record<string, Pt>).map(([k, p]) => [k, wide(p)]),
);

/** Power flowing from exporter to importer, bowed a little. The dashes march towards the importer. */
const FLOWS = [
  ["FR", "GB", 6],
  ["FR", "IT", -6],
  ["NO", "DE", 5],
  ["DE", "PL", 5],
] as const;

function flow(from: Pt, to: Pt, bow: number) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const cx = (x1 + x2) / 2 + ((y2 - y1) / len) * bow;
  const cy = (y1 + y2) / 2 - ((x2 - x1) / len) * bow;
  // Arrowhead 60% of the way, turned along the curve there.
  const t = 0.6;
  const ax = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2;
  const ay = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2;
  const tx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
  const ty = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
  return { d: `M${x1.toFixed(1)} ${y1}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2}`, arrow: `translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${((Math.atan2(ty, tx) * 180) / Math.PI).toFixed(0)})` };
}

const SCALE = [CLEAN, MID, FOSSIL, COAL];

export function EuropePowerArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="power-grid-europe-scale" x1="0" x2="0" y1="1" y2="0">
          {SCALE.map((c, i) => (
            <stop key={c} offset={i / (SCALE.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>

      {LAND.map(([pts, fill], i) => (
        <path key={i} d={smoothClosed(pts.map(wide))} fill={fill} fillOpacity="0.72" stroke="#0c0b14" strokeWidth="1" />
      ))}
      <path d={GERMANY} fill={COAL} fillOpacity="0.72" stroke="#0c0b14" strokeWidth="1" className={styles.wind} />

      {FLOWS.map(([a, b, bow]) => {
        const f = flow(C[a], C[b], bow);
        return (
          <g key={`${a}${b}`}>
            <path d={f.d} fill="none" stroke="#0c0b14" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
            <path d={f.d} className="dash-flow" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M3 0L-2 -2.6L-0.9 0L-2 2.6Z" transform={f.arrow} fill="#ffffff" />
          </g>
        );
      })}

      {Object.entries(C).map(([code, [x, y]]) => (
        <circle key={code} cx={x.toFixed(1)} cy={y} r="2" fill="#0c0b14" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1" />
      ))}

      <rect x="170" y="22" width="5" height="68" rx="2.5" fill="url(#power-grid-europe-scale)" />
    </svg>
  );
}
