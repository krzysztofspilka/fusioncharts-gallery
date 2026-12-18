import styles from "./FollowTheSunArt.module.css";
import { smoothClosed, smoothOpen, type Pt } from "./smooth";

/** Longitude and latitude to tile units, a plain equirectangular world. */
const P = (lon: number, lat: number): Pt => [6 + (lon + 180) * 0.5, 6 + (80 - lat) * 0.72];
const shape = (pts: [number, number][]) => smoothClosed(pts.map(([lon, lat]) => P(lon, lat)), 0.9);

const LAND = [
  // North America
  shape([[-165, 63], [-140, 70], [-100, 72], [-75, 66], [-58, 52], [-75, 40], [-80, 27], [-97, 18], [-108, 24], [-122, 38], [-132, 55], [-152, 59]]),
  // South America
  shape([[-79, 9], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-52, -33], [-66, -54], [-73, -45], [-71, -20], [-81, -5]]),
  // Europe and Asia
  shape([[-10, 37], [-9, 44], [-2, 49], [8, 56], [20, 68], [40, 71], [70, 73], [100, 77], [140, 72], [178, 67], [162, 58], [142, 47], [128, 37], [121, 28], [110, 20], [104, 10], [96, 18], [88, 22], [80, 8], [72, 21], [57, 25], [52, 17], [44, 13], [35, 30], [26, 38], [12, 40], [2, 40]]),
  // Africa
  shape([[-17, 21], [-9, 32], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [40, -16], [33, -27], [20, -35], [13, -18], [9, 0], [-8, 5], [-16, 12]]),
  // Australia
  shape([[114, -22], [131, -12], [142, -11], [153, -26], [146, -39], [130, -32], [116, -34]]),
  // Britain and Japan, so London and Tokyo sit on land
  shape([[-5, 50], [1.5, 51.5], [-1, 56], [-4, 58.5], [-6.5, 56]]),
  shape([[130, 31], [140, 35], [143, 42], [140, 41.5], [134, 35]]),
];

/** Where the band sits in the still frame: day over Europe and Asia, night over the Americas. */
const OFFSET = 68;
const PERIOD = 192;
const LOOP = 6;

/** How far the terminator leans at height `y`, so the edge reads as a curve rather than a wall. */
const lean = (y: number) => 6 * Math.sin(((y - 56) / 56) * (Math.PI / 2));

/** The night side: 96 units wide, between two copies of the same leaning curve. */
function night(o: number): string {
  const ys = Array.from({ length: 19 }, (_, i) => -16 + i * 8);
  const left = ys.map((y): Pt => [o + 96 + lean(y), y]);
  const right = ys.map((y): Pt => [o + 192 + lean(y), y]).reverse();
  return `${smoothOpen(left)}L${smoothOpen(right).slice(1)}Z`;
}

/** The trading day's handover, east to west. Each market lights while the day side is over it. */
const MARKETS = [
  [151, -34],
  [140, 36],
  [114, 22],
  [73, 19],
  [0, 51],
  [-74, 41],
].map(([lon, lat]) => {
  const [x, y] = P(lon, lat);
  const phase = ((((x - OFFSET - lean(y)) / PERIOD) % 1) + 1) % 1;
  return { x, y, delay: `${(-phase * LOOP).toFixed(2)}s`, lit: phase < 0.49 || phase > 0.99 };
});

export function FollowTheSunArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="follow-the-sun-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd166" stopOpacity="0.36" />
          <stop offset="1" stopColor="#ffd166" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="follow-the-sun-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.04" stopColor="#ffffff" />
          <stop offset="0.96" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id="follow-the-sun-soft" x="-0.1" y="-0.1" width="1.2" height="1.2">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        <clipPath id="follow-the-sun-land">
          {LAND.map((d) => (
            <path key={d} d={d} />
          ))}
        </clipPath>
        <mask id="follow-the-sun-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="192" height="112">
          <rect width="192" height="112" fill="url(#follow-the-sun-fade)" />
        </mask>
      </defs>

      {/* Daylight, a soft glow that fades out at the tile's sides. */}
      <g mask="url(#follow-the-sun-mask)">
        <g transform={`translate(${OFFSET} 0)`}>
          <g className={styles.band}>
            {[-PERIOD, 0, PERIOD].map((o) => (
              <circle key={o} cx={o + 48 + lean(58)} cy="58" r="42" fill="url(#follow-the-sun-glow)" />
            ))}
          </g>
        </g>
      </g>

      <g fill="#8a6cff" fillOpacity="0.42" stroke="#b9a8ff" strokeOpacity="0.3" strokeWidth="0.6">
        {LAND.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      {/* Night falls on the land only, so the terminator reads without a dark box round the map. */}
      <g clipPath="url(#follow-the-sun-land)">
        <g transform={`translate(${OFFSET} 0)`}>
          <g className={styles.band}>
            {[-PERIOD, 0, PERIOD].map((o) => (
              <path key={o} d={night(o)} fill="#05040c" fillOpacity="0.62" filter="url(#follow-the-sun-soft)" />
            ))}
          </g>
        </g>
      </g>

      {MARKETS.map((m) => (
        <g key={`${m.x},${m.y}`}>
          <circle cx={m.x} cy={m.y} r="5.5" fill="#ffd166" opacity={m.lit ? 0.3 : 0} className={styles.halo} style={{ animationDelay: m.delay }} />
          <circle cx={m.x} cy={m.y} r="2.4" fill={m.lit ? "#ffd166" : "#4b4766"} stroke="#0c0b14" strokeWidth="0.7" className={styles.market} style={{ animationDelay: m.delay }} />
        </g>
      ))}
    </svg>
  );
}
