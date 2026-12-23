import { WORLD } from "./geo";
import { Art, C, Panel, Ripple, WorldMap } from "./kit";

/** World Heritage sites by continent as shade: Europe leads, and it is the one opened. */
const SHADE = { eu: 0.6, as: 0.4, af: 0.2, na: 0.17, sa: 0.13, oc: 0.07 };
/** Its top countries, stacked by kind of site: cultural, natural, mixed. */
const BARS = [
  [26, 3, 1],
  [24, 3, 1],
  [22, 2, 0],
  [20, 2, 1],
  [16, 3, 0],
];
const KINDS = [C.amber, C.green, C.blue];

/** Drill-down Map: continents shaded by their sites, Europe opened into its countries by kind. */
export function DrillDownMapArt({ className }: { className?: string }) {
  const [px, py] = WORLD.at.paris;
  return (
    <Art className={className}>
      <defs>
        <linearGradient id="drill-down-map-ramp" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={C.violet} stopOpacity="0.1" />
          <stop offset="1" stopColor={C.violet} stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <WorldMap shade={SHADE}>
        <path className="dash-flow" style={{ animationDuration: "3s" }} d={WORLD.continents.eu} fill="none" stroke={C.lavender} strokeOpacity="0.95" strokeWidth="0.7" strokeLinejoin="round" />
      </WorldMap>

      {/* The leader from the opened continent down to its panel. */}
      <path d={`M${px} ${py}V58H52V64`} fill="none" stroke={C.lavender} strokeOpacity="0.45" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
      <Ripple at={[px, py]} r={6} color={C.lavender} seconds={2.8} />
      <circle cx={px} cy={py} r="1.6" fill="#ffffff" stroke={C.violet} strokeWidth="0.8" />

      <Panel x={8} y={64} w={74} h={42} />
      <rect x="13" y="69" width="18" height="2" rx="1" fill="#ffffff" fillOpacity="0.3" />
      {BARS.map((row, i) => {
        let x = 13;
        return (
          <g key={i} className="dash-breathe" style={{ animationDuration: "2.4s", animationDelay: `${-i * 0.35}s` }}>
            {row.map((w, k) => {
              const at = x;
              x += w * 1.3;
              return <rect key={k} x={at} y={75 + i * 5.6} width={w * 1.3} height="3.4" rx="0.8" fill={KINDS[k]} fillOpacity="0.85" />;
            })}
          </g>
        );
      })}
      {/* The split by kind, as a small doughnut. */}
      <g transform="translate(70 87)" fill="none" strokeWidth="3.2">
        <circle r="6" stroke={KINDS[0]} strokeOpacity="0.85" strokeDasharray="30.5 37.7" transform="rotate(-90)" />
        <circle r="6" stroke={KINDS[1]} strokeOpacity="0.85" strokeDasharray="6 37.7" strokeDashoffset="-30.5" transform="rotate(-90)" />
        <circle r="6" stroke={KINDS[2]} strokeOpacity="0.85" strokeDasharray="1.2 37.7" strokeDashoffset="-36.5" transform="rotate(-90)" />
      </g>

      {/* The colour key, from fewer sites to more. */}
      <rect x="140" y="99" width="44" height="2.6" rx="1.3" fill="url(#drill-down-map-ramp)" />
      <g stroke="#ffffff" strokeOpacity="0.3" strokeWidth="0.5">
        <line x1="140.3" x2="140.3" y1="103" y2="105" />
        <line x1="183.7" x2="183.7" y1="103" y2="105" />
      </g>
    </Art>
  );
}
