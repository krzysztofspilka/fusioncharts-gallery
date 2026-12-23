import { WEST } from "./geo";
import { Art, C, Cells, INK, Land, Mover, Panel, Ripple, fix, type Pt } from "./kit";

/** California sits in the left of the tile; the incident inset fills the right. */
const MAP: Pt = [2, 4];
const FIRE: Pt = [MAP[0] + WEST.at.fire[0], MAP[1] + WEST.at.fire[1]];

/** Smoke as cells of density, carried south-east by the wind and thinning as it spreads; unhealthy air is pink. */
const SMOKE = (() => {
  const size = 3;
  const heading = 0.6;
  const cells: { x: number; y: number; color: string; level: number }[] = [];
  for (let x = 0; x < WEST.w; x += size) {
    for (let y = 0; y < WEST.h; y += size) {
      const dx = x + size / 2 - WEST.at.fire[0];
      const dy = y + size / 2 - WEST.at.fire[1];
      const u = dx * Math.cos(heading) + dy * Math.sin(heading);
      const v = -dx * Math.sin(heading) + dy * Math.cos(heading);
      if (u < -3) continue;
      const f = Math.exp(-((v / (2 + 0.3 * Math.max(0, u))) ** 2)) * Math.exp(-Math.max(0, u) / 34);
      if (f < 0.2) continue;
      const [color, level] = f > 0.7 ? [C.pink, 0.95] : f > 0.5 ? [C.violet, 0.85] : f > 0.33 ? [C.lavender, 0.55] : [C.lavender, 0.28];
      cells.push({ x: MAP[0] + x, y: MAP[1] + y, color, level });
    }
  }
  return cells;
})();

/** The fire's perimeter in the inset: a head running east-south-east, with finger-like edges. */
const CENTRE: Pt = [144, 58];
const PERIMETER = Array.from({ length: 64 }, (_, i) => {
  const t = (i / 64) * 2 * Math.PI;
  const r = 15 * (1 + 0.38 * Math.cos(t - 0.3)) * (1 + 0.07 * Math.sin(5 * t) + 0.05 * Math.sin(9 * t + 1) + 0.03 * Math.sin(17 * t + 2) + 0.02 * Math.sin(29 * t));
  return [fix(CENTRE[0] + r * Math.cos(t)), fix(CENTRE[1] + r * 0.82 * Math.sin(t))] as Pt;
});
const outline = (from: number, to: number) => PERIMETER.slice(from, to + 1).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
/** Completed line round the heel, and the uncontrolled edge round the head. */
const CONTAINED = outline(20, 56);
const OPEN_EDGE = `${outline(56, 63)}${outline(0, 20).replace(/^M/, "L")}`;

/** Division tags round the perimeter, coloured by the state of their line. */
const DIVISIONS: [number, string][] = [
  [26, C.green],
  [36, C.green],
  [46, C.green],
  [54, C.amber],
  [4, C.pink],
  [14, C.amber],
];

/** A helicopter's loop from the reservoir to the fire's edge and back, and the air tanker laying retardant. */
const HELICOPTER = "M117 27Q140 20 156 44Q136 34 117 27Z";
const TANKER = "M170 34L181 74";

/** Wildfire Response Operations: the smoke over California, and the incident map of the fire itself. */
export function WildfireSmokeArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <defs>
        <clipPath id="wildfire-smoke-map">
          <rect x={MAP[0]} y={MAP[1]} width={WEST.w} height={WEST.h} />
        </clipPath>
      </defs>
      <g clipPath="url(#wildfire-smoke-map)">
        <g transform={`translate(${MAP[0]} ${MAP[1]})`}>
          {Object.entries(WEST.states).map(([code, d]) => (
            <Land key={code} d={d} dim={code !== "CA"} />
          ))}
        </g>
        <Cells cells={SMOKE} size={3} />
        {[WEST.at.sacramento, WEST.at.sanFrancisco, WEST.at.reno, WEST.at.redding, WEST.at.fresno, WEST.at.losAngeles, WEST.at.lasVegas].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={MAP[0] + x - 1} y={MAP[1] + y - 1} width="2" height="2" fill="#ffffff" fillOpacity="0.8" stroke={INK} strokeWidth="0.5" />
        ))}
      </g>

      {/* The zoom from the fire to its incident map. */}
      <rect x={FIRE[0] - 4} y={FIRE[1] - 4} width="8" height="8" fill="none" stroke={C.lavender} strokeOpacity="0.7" strokeWidth="0.5" />
      <path d={`M${FIRE[0] + 4} ${FIRE[1] - 4}L104 8`} stroke={C.lavender} strokeOpacity="0.3" strokeWidth="0.5" />
      <Ripple at={FIRE} r={7} color={C.pink} seconds={2.4} />
      <circle cx={FIRE[0]} cy={FIRE[1]} r="1.6" fill={C.pink} stroke={INK} strokeWidth="0.6" />

      <Panel x={104} y={8} w={84} h={96} />
      {/* Evacuation order and warning zones round the towns in the fire's path. */}
      <rect x="164" y="40" width="20" height="16" rx="5" fill={C.pink} fillOpacity="0.06" stroke={C.pink} strokeOpacity="0.8" strokeWidth="0.5" strokeDasharray="1.4 1" />
      <rect x="160" y="62" width="24" height="18" rx="5" fill={C.amber} fillOpacity="0.05" stroke={C.amber} strokeOpacity="0.8" strokeWidth="0.5" strokeDasharray="1.4 1" />
      <rect x="173" y="47" width="2.4" height="2.4" fill="#ffffff" fillOpacity="0.85" />
      <rect x="171" y="70" width="2.4" height="2.4" fill="#ffffff" fillOpacity="0.85" />

      <ellipse cx="114" cy="26" rx="4.5" ry="2.4" fill={C.blue} fillOpacity="0.35" stroke={C.blue} strokeOpacity="0.8" strokeWidth="0.5" />
      <path d={`M${PERIMETER.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`} fill={C.pink} fillOpacity="0.12" />
      <path d={CONTAINED} fill="none" stroke="#f1edff" strokeWidth="1.1" strokeLinejoin="round" />
      <path className="dash-blink" style={{ animationDuration: "1.8s" }} d={OPEN_EDGE} fill="none" stroke={C.pink} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
      {DIVISIONS.map(([i, color]) => (
        <rect key={i} x={fix(PERIMETER[i][0] - 1.6)} y={fix(PERIMETER[i][1] - 1.6)} width="3.2" height="3.2" rx="0.6" fill={INK} stroke={color} strokeWidth="0.8" />
      ))}

      <path d={TANKER} stroke={C.amber} strokeOpacity="0.8" strokeWidth="0.9" strokeDasharray="1.6 1" />
      <path d={HELICOPTER} fill="none" stroke={C.teal} strokeOpacity="0.3" strokeWidth="0.5" strokeDasharray="1 1.2" />
      <Mover d={HELICOPTER} color={C.teal} at={30} seconds={4.2} size={2} />
      <Mover d={TANKER} color={C.amber} at={50} seconds={2.6} size={2.2} />

      {/* Containment: completed line against the whole perimeter. */}
      <rect x="110" y="96" width="72" height="2.4" rx="1.2" fill="#ffffff" fillOpacity="0.07" />
      <rect className="dash-grow" style={{ animationDuration: "3.4s" }} x="110" y="96" width={72 * 0.34} height="2.4" rx="1.2" fill={C.green} />
    </Art>
  );
}
