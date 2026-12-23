import { EUROPE } from "./geo";
import { Art, C, EuropeMap, INK, Panel, fix, type EuropeCode, type Pt } from "./kit";

const { at } = EUROPE;

/** Carbon intensity of each country's power in a typical recent year, in four bands from clean to coal-heavy. */
const BANDS: [string, number, EuropeCode[]][] = [
  [C.green, 0.78, ["no", "se", "fr", "ch", "is", "fi", "al", "sk"]],
  [C.teal, 0.62, ["at", "dk", "be", "es", "pt", "lv", "lt", "hu", "ro", "gb", "ie", "hr", "si", "lu"]],
  [C.amber, 0.9, ["it", "nl", "de", "gr", "bg", "cz", "me", "ee"]],
  [C.pink, 0.88, ["pl", "rs", "ba", "xk", "mk"]],
];
const SHADE = Object.fromEntries(BANDS.flatMap(([color, level, codes]) => codes.map((code) => [code, [color, level] as const])));

/** Flows across borders, from exporter to importer. Germany to France has just reversed in the evening wind. */
const FLOWS: [Pt, Pt, boolean][] = [
  [at.FR, at.GB, false],
  [at.FR, at.IT, false],
  [at.FR, at.CH, false],
  [at.FR, at.BE, false],
  [at.NO, at.DK, false],
  [at.SE, at.FI, false],
  [at.NO, at.NL, false],
  [at.DK, at.DE, false],
  [at.DE, at.PL, false],
  [at.ES, at.PT, false],
  [at.DE, at.FR, true],
];

/** France's generation by hour: nuclear, hydro, wind, solar and gas, stacked. */
const MIX = Array.from({ length: 12 }, (_, h) => {
  const solar = Math.max(0, Math.sin(((h - 2) / 8) * Math.PI)) * 7;
  return [16, 4 + (h % 3), 5 + 3 * Math.sin(h / 2), solar, 2 + (h > 8 ? 3 : 0)].map(fix);
});
const MIX_COLORS = [C.violet, C.blue, C.teal, C.yellow, C.amber];

/** Grid Carbon and Power Flows: countries by carbon intensity, power crossing borders and one country's mix. */
export function EuropePowerArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <EuropeMap id="power-grid-europe" x={4} y={4} shade={SHADE}>
        {FLOWS.map(([a, b, reversed]) => {
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const len = Math.hypot(dx, dy);
          const [ux, uy] = [fix(dx / len), fix(dy / len)];
          const tip: Pt = [fix(b[0] - ux * 2.6), fix(b[1] - uy * 2.6)];
          const color = reversed ? C.pink : "#f1edff";
          return (
            <g key={`${a}-${b}`}>
              {/* A dark casing under the line, so it reads over any shade. */}
              <line x1={a[0]} y1={a[1]} x2={tip[0]} y2={tip[1]} stroke={INK} strokeOpacity="0.9" strokeWidth="1.8" strokeLinecap="round" />
              <line className="dash-flow" style={{ animationDuration: reversed ? "1.6s" : "2.4s" }} x1={a[0]} y1={a[1]} x2={tip[0]} y2={tip[1]} stroke={color} strokeOpacity="0.9" strokeWidth="0.7" strokeLinecap="round" />
              <path d={`M${fix(tip[0] + ux * 2)} ${fix(tip[1] + uy * 2)}L${fix(tip[0] - uy * 1.3)} ${fix(tip[1] + ux * 1.3)}L${fix(tip[0] + uy * 1.3)} ${fix(tip[1] - ux * 1.3)}Z`} fill={color} />
            </g>
          );
        })}
      </EuropeMap>

      <Panel x={124} y={8} w={64} h={62} />
      <rect x="130" y="13" width="16" height="2" rx="1" fill="#ffffff" fillOpacity="0.3" />
      {MIX.map((parts, h) => {
        let top = 64;
        return (
          <g key={h} className="dash-breathe" style={{ animationDuration: "2.8s", animationDelay: `${-h * 0.22}s` }}>
            {parts.map((v, i) => {
              top = fix(top - v * 1.1);
              return v > 0.2 ? <rect key={i} x={fix(130 + h * 4.6)} y={top} width="3.4" height={fix(v * 1.1 - 0.4)} rx="0.5" fill={MIX_COLORS[i]} fillOpacity="0.85" /> : null;
            })}
          </g>
        );
      })}

      {/* The colour key, clean to dirty. */}
      {BANDS.map(([color], i) => (
        <rect key={color} x={124 + i * 16.3} y="80" width="14.8" height="3" rx="1" fill={color} fillOpacity="0.75" />
      ))}
      <g stroke="#ffffff" strokeOpacity="0.3" strokeWidth="0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={124 + i * 16.3 - (i === 4 ? 1.5 : 0)} x2={124 + i * 16.3 - (i === 4 ? 1.5 : 0)} y1="85" y2="87" />
        ))}
      </g>
    </Art>
  );
}
