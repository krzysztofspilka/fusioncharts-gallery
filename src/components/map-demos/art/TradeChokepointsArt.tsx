import { WORLD } from "./geo";
import { Art, C, Dot, EdgeFade, Mover, Ring, Ripple, WorldMap } from "./kit";

const { at, lines } = WORLD;

/** Lanes that still run, each with its ships: [path, colour, where each ship rests, seconds a voyage takes]. */
const OPEN: [string, string, number[], number][] = [
  [lines.laneCape, C.amber, [12, 44, 76], 12],
  [lines.laneGulf, C.teal, [40], 5],
  [lines.lanePanama, C.teal, [30], 6],
  [lines.laneAtlantic, C.teal, [20, 70], 7],
];

/** Daily transits for 26 weeks: Bab el-Mandeb falls away after the warning, and the Cape takes its traffic. */
const WEEKS = Array.from({ length: 27 }, (_, i) => i);
const STEP = 172 / 26;
const after = (i: number) => Math.max(0, Math.min(1, (i - 9) / 5));
const RED_SEA = WEEKS.map((i) => `${(10 + i * STEP).toFixed(1)},${(93 + 9 * after(i) + 0.6 * Math.sin(i * 1.9)).toFixed(1)}`).join(" ");
const CAPE = WEEKS.map((i) => `${(10 + i * STEP).toFixed(1)},${(103.5 - 9 * after(i) + 0.6 * Math.sin(i * 2.3 + 1)).toFixed(1)}`).join(" ");

/** Maritime Chokepoint Monitor: Bab el-Mandeb closed, the Suez lane idle and ships swinging round the Cape. */
export function TradeChokepointsArt({ className }: { className?: string }) {
  const [bx, by] = at.babElMandeb;
  return (
    <Art className={className}>
      <defs>
        <pattern id="trade-chokepoints-hatch" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="2" stroke={C.pink} strokeOpacity="0.55" strokeWidth="0.6" />
        </pattern>
        <EdgeFade id="trade-chokepoints-fade" />
      </defs>
      <WorldMap>
        {/* The security warning area over the southern Red Sea and the Gulf of Aden. */}
        <ellipse cx={bx - 1.5} cy={by - 2.2} rx="6.5" ry="4.2" transform={`rotate(-35 ${bx - 1.5} ${by - 2.2})`} fill="url(#trade-chokepoints-hatch)" stroke={C.pink} strokeOpacity="0.7" strokeWidth="0.5" strokeDasharray="1.2 1" />

        <path d={lines.laneSuez} fill="none" stroke={C.pink} strokeOpacity="0.6" strokeWidth="0.9" strokeDasharray="1.6 1.6" />
        {OPEN.map(([d, color]) => (
          <path key={d} d={d} fill="none" stroke={color} strokeOpacity="0.75" strokeWidth="1.2" strokeLinejoin="round" />
        ))}
        {OPEN.flatMap(([d, color, ships, seconds]) => ships.map((s) => <Mover key={`${d.slice(0, 12)}${s}`} d={d} color={color} at={s} seconds={seconds} size={2.6} />))}

        {[at.malacca, at.hormuz, at.gibraltar, at.panama, at.bosporus].map((p) => (
          <Ring key={`${p}`} at={p} r={1.6} color={C.teal} />
        ))}
        <Ring at={at.suez} r={1.8} color={C.pink} />
        <Ripple at={at.babElMandeb} r={8} color={C.pink} seconds={2.6} />
        <Dot at={at.babElMandeb} r={2.2} color={C.pink} />
        <Ripple at={at.capeOfGoodHope} r={9} color={C.amber} seconds={3.4} delay={1} />
        <Dot at={at.capeOfGoodHope} r={2.8} color={C.amber} />
      </WorldMap>

      <g mask="url(#trade-chokepoints-fade)">
        <line x1="8" x2="184" y1="107.5" y2="107.5" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.5" />
        <line x1={10 + 9 * STEP} x2={10 + 9 * STEP} y1="90" y2="108" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.5" strokeDasharray="1 1.2" />
        <polyline className="dash-draw" style={{ animationDuration: "5s" }} points={RED_SEA} fill="none" stroke={C.pink} strokeWidth="1.2" strokeLinejoin="round" />
        <polyline className="dash-draw" style={{ animationDuration: "5s" }} points={CAPE} fill="none" stroke={C.amber} strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    </Art>
  );
}
