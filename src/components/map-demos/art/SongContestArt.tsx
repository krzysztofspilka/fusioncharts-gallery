import { EUROPE } from "./geo";
import { Art, C, Dot, EuropeMap, Mover, Panel, Ripple, arc, type Pt } from "./kit";

const { at } = EUROPE;

/** Sweden's jury votes: its points fly out to the acts it chose, the 12 last and brightest. */
const VOTES: [Pt, number][] = [
  [at.madrid, 4],
  [at.london, 5],
  [at.athens, 6],
  [at.zagreb, 7],
  [at.rome, 8],
  [at.paris, 10],
  [at.helsinki, 12],
];
const FROM = at.stockholm;
const PATHS = VOTES.map(([to], i) => arc(FROM, to, i % 2 ? 7 : -7));

/** The scoreboard after this vote: jury and televote points, leader first. */
const BOARD: [number, number][] = [
  [41, 27],
  [33, 31],
  [30, 18],
  [22, 20],
  [19, 14],
  [15, 12],
  [12, 9],
];

/** Contest Voting Results: one country's points flying across Europe, and the scoreboard re-sorting. */
export function SongContestArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <EuropeMap
        id="song-contest"
        x={2}
        y={4}
        shade={{ fi: [C.violet, 0.55], fr: [C.violet, 0.5], it: [C.violet, 0.38], hr: [C.violet, 0.3], gr: [C.violet, 0.24], gb: [C.violet, 0.2], es: [C.violet, 0.16], ua: [C.violet, 0.22], se: [C.lavender, 0.12] }}
      >
        {PATHS.map((d, i) => {
          const twelve = VOTES[i][1] === 12;
          return <path key={d} d={d} fill="none" stroke={twelve ? C.pink : C.lavender} strokeOpacity={twelve ? 0.95 : 0.5} strokeWidth={twelve ? 1.6 : 0.5 + VOTES[i][1] * 0.06} strokeLinecap="round" />;
        })}
        {PATHS.map((d, i) => (
          <Mover key={`m${d}`} d={d} color={VOTES[i][1] === 12 ? C.pink : "#f1edff"} at={55 + i * 5} seconds={2.4 + i * 0.25} size={VOTES[i][1] === 12 ? 2.2 : 1.4} />
        ))}
        {VOTES.map(([p, points]) => (
          <Dot key={`${p}`} at={p} r={points === 12 ? 2.2 : 1.5} color={points === 12 ? C.pink : C.violet} />
        ))}
        {/* The spotlight on the country voting now. */}
        <circle cx={FROM[0]} cy={FROM[1]} r="6" fill="none" stroke={C.lavender} strokeOpacity="0.8" strokeWidth="0.5" strokeDasharray="1.2 1" />
        <Ripple at={FROM} r={10} color={C.lavender} seconds={2.4} />
        <Dot at={FROM} r={2} color="#ffffff" />
      </EuropeMap>

      <Panel x={120} y={8} w={68} h={96} />
      <rect x="126" y="13" width="20" height="2" rx="1" fill="#ffffff" fillOpacity="0.3" />
      {BOARD.map(([jury, tele], i) => {
        const y = 22 + i * 11.4;
        return (
          <g key={i}>
            <rect x="126" y={y} width="4" height="4" rx="0.8" fill={i === 1 ? C.pink : "#ffffff"} fillOpacity={i === 1 ? 0.9 : 0.18} />
            <rect x="133" y={y} width={jury * 0.62} height="4" rx="1" fill={C.violet} fillOpacity="0.85" />
            <rect className="dash-grow" style={{ animationDuration: "2.6s", animationDelay: `${-i * 0.3}s` }} x={133 + jury * 0.62 + 0.6} y={y} width={tele * 0.62} height="4" rx="1" fill={C.teal} fillOpacity="0.85" />
          </g>
        );
      })}
    </Art>
  );
}
