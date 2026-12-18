import styles from "./SongContestArt.module.css";
import { smoothClosed, type Pt } from "./smooth";

/** Longitude and latitude to tile units, western Europe on the left of the tile. */
const P = (lon: number, lat: number): Pt => [16 + (lon + 11) * 2, 6 + (71 - lat) * 2.75];
const shape = (pts: [number, number][]) => smoothClosed(pts.map(([lon, lat]) => P(lon, lat)), 0.9);

/** Countries shaded like the map's points-so-far range, Finland in the lead. */
const LAND: { d: string; fill: string; winner?: boolean }[] = [
  // Iberia
  { d: shape([[-9, 43.5], [-2, 43.6], [3, 42], [0, 39], [-1.5, 37], [-5.5, 36], [-9, 37], [-9.5, 40]]), fill: "#5543b0" },
  // Britain and Ireland
  { d: shape([[-5, 50], [1.5, 51.2], [0.5, 53], [-1.8, 55.6], [-2, 58.4], [-5, 58.5], [-6, 56.2], [-3, 54.2], [-4.6, 52.2]]), fill: "#ab95ff" },
  { d: shape([[-10, 51.8], [-6, 52.2], [-6, 55], [-8.2, 55.2], [-10, 53.8]]), fill: "#3b3270" },
  // The mainland, France to the Black Sea
  {
    d: shape([[-4.5, 48.4], [-1.2, 46], [-1.5, 43.5], [3, 43.2], [7.5, 43.8], [13.5, 45.6], [19, 42], [21, 39], [23.5, 37.8], [26, 40.8], [28.5, 41.2], [28.5, 44], [30.5, 46.5], [31, 52], [24, 54.8], [19, 54.4], [14, 54], [10.5, 54.2], [9.5, 57], [8, 55.5], [4.5, 53], [2, 51]]),
    fill: "#3b3270",
  },
  // Italy
  { d: shape([[7.5, 44.2], [12.5, 44.4], [14, 42], [16.5, 41], [18.5, 40.2], [16, 38], [15.6, 38.6], [12.5, 41.8], [10, 43.5]]), fill: "#7d5ff0" },
  // Norway and Sweden
  { d: shape([[5.2, 59.5], [5.5, 62.5], [11, 64.5], [16, 68.5], [22, 70.4], [27, 70.6], [24, 68], [19.5, 65.2], [17.6, 62], [19, 59.5], [16.5, 57], [13, 55.5], [12, 57.5], [10.5, 59.2], [7.5, 58]]), fill: "#5543b0" },
  // Finland
  { d: shape([[21.5, 60.4], [25, 60.2], [29.5, 61.4], [30.5, 63.8], [29.2, 67], [27.8, 69.6], [24.2, 68.2], [24.6, 65.6], [21.6, 63.2]]), fill: "#ff6b9d", winner: true },
];

/** The voting country, Germany, and where its jury's points go. Thicker for more points. */
const VOTER = P(10, 51);
const FLOWS: [Pt, number][] = [
  [P(-1.5, 53), 10],
  [P(12.5, 42.6), 8],
  [P(-4, 40), 7],
  [P(15.5, 61), 5],
];
const WINNER = P(26, 63.4);

/** A gentle arc from the voter to `to`, bowed to its left. */
function arc(to: Pt, bow = 0.22): string {
  const [x1, y1] = VOTER;
  const [x2, y2] = to;
  const cx = (x1 + x2) / 2 + (y2 - y1) * bow;
  const cy = (y1 + y2) / 2 - (x2 - x1) * bow;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** The scoreboard: [jury, televote] bar lengths. Finland finishes on top once its televote is in. */
const BOARD: { jury: number; tele: number; color: string; row: string | undefined; tele0?: boolean }[] = [
  { jury: 20, tele: 28, color: "#ff6b9d", row: styles.up, tele0: true },
  { jury: 24, tele: 16, color: "#ab95ff", row: styles.down },
  { jury: 17, tele: 15, color: "#7d5ff0", row: undefined },
  { jury: 13, tele: 11, color: "#5543b0", row: undefined },
];
const BOARD_X = 130;
const BOARD_Y = 30;
const ROW = 14;

export function SongContestArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {LAND.map((l) => (
        <path key={l.d} d={l.d} fill={l.fill} fillOpacity={l.winner ? 0.9 : 0.8} stroke="#0c0b14" strokeWidth="0.7" className={l.winner ? styles.winner : undefined} />
      ))}

      {FLOWS.map(([to, points]) => (
        <path key={to.join()} className={styles.flow} d={arc(to)} pathLength={100} fill="none" stroke="#f5a623" strokeWidth={0.5 + points * 0.11} strokeLinecap="round" />
      ))}
      <path className={styles.twelve} d={arc(WINNER, -0.18)} pathLength={100} fill="none" stroke="#ff6b9d" strokeWidth="2.2" strokeLinecap="round" />

      {FLOWS.map(([[x, y]]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="2.6" fill="#0c0b14" stroke="#f5a623" strokeWidth="1" />
      ))}
      <circle cx={WINNER[0]} cy={WINNER[1]} r="3" fill="#ffffff" stroke="#0c0b14" strokeWidth="0.8" />

      <circle className="dash-ripple" cx={VOTER[0]} cy={VOTER[1]} r="8" fill="none" stroke="#e8ebf2" strokeOpacity="0.7" strokeWidth="1" />
      <circle cx={VOTER[0]} cy={VOTER[1]} r="2.8" fill="#e8ebf2" stroke="#0c0b14" strokeWidth="0.8" />

      <g className={styles.chip}>
        <rect x={WINNER[0] + 4} y={WINNER[1] + 4} width="11" height="7.4" rx="2" fill="#ff6b9d" />
        <text x={WINNER[0] + 9.5} y={WINNER[1] + 9.4} textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#14161d" fontFamily="Inter, system-ui, sans-serif">
          12
        </text>
      </g>

      {BOARD.map((b, i) => {
        const y = BOARD_Y + i * ROW;
        return (
          <g key={b.color} className={b.row}>
            <circle cx={BOARD_X} cy={y + 3} r="2.4" fill={b.color} />
            <rect x={BOARD_X + 6} y={y} width={b.jury} height="6" rx="1.5" fill="#f5a623" fillOpacity="0.9" />
            <rect className={b.tele0 ? styles.tele : undefined} x={BOARD_X + 6 + b.jury + 1} y={y} width={b.tele} height="6" rx="1.5" fill="#5fdcc0" fillOpacity="0.9" />
          </g>
        );
      })}
    </svg>
  );
}
