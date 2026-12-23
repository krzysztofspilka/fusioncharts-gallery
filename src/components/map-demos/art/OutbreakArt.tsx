import type { CSSProperties } from "react";
import { WORLD } from "./geo";
import { Art, C, EdgeFade, Mover, Ripple, WorldMap, fix, type Pt } from "./kit";

const { at, lines, countries } = WORLD;

/** New cases per 100,000 people, as shade: the variant's first countries are darkest. */
const SHADE: [string, number][] = [
  [countries.de, 0.55],
  [countries.fr, 0.42],
  [countries.gb, 0.4],
  [countries.it, 0.36],
  [countries.es, 0.32],
  [countries.us, 0.3],
  [countries.in, 0.26],
  [countries.br, 0.22],
  [countries.ir, 0.22],
  [countries.za, 0.18],
  [countries.cn, 0.14],
  [countries.au, 0.12],
];

/** Travel links from Frankfurt, where the variant appears. */
const LINKS = [lines.frankfurtNewYork, lines.frankfurtSaoPaulo, lines.frankfurtJohannesburg, lines.frankfurtDelhi, lines.frankfurtTokyo, lines.frankfurtLagos];

/** Total cases as circles, in the red-circle style of outbreak dashboards. */
const CASES: [Pt, number][] = [
  [at.frankfurt, 4.4],
  [at.newYork, 3.6],
  [at.london, 3.0],
  [at.madrid, 2.5],
  [at.delhi, 3.0],
  [at.saoPaulo, 2.6],
  [at.johannesburg, 2.0],
  [at.tokyo, 2.2],
  [at.lagos, 1.7],
];

/** Daily cases, 64 days of two waves: the first, then the variant's taller one. */
const DAYS = Array.from({ length: 64 }, (_, i) => fix(1 + 8 * Math.exp(-(((i - 16) / 7) ** 2)) + 13 * Math.exp(-(((i - 47) / 6.5) ** 2)) + 0.8 * Math.sin(i * 1.7)));
const BAR = 172 / DAYS.length;
const AVERAGE = DAYS.map((_, i) => {
  const week = DAYS.slice(Math.max(0, i - 6), i + 1);
  return `${(10 + i * BAR + 0.8).toFixed(1)},${(107 - (week.reduce((a, b) => a + b, 0) / week.length) * 0.95).toFixed(1)}`;
}).join(" ");
const TODAY = 40;
const TODAY_X = fix(10 + TODAY * BAR + 0.8);

const SCRUB: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `${fix((DAYS.length - TODAY - 1) * BAR)}px`, animationDuration: "6s" };

/** Outbreak Surveillance: shaded countries, case circles, travel links and the daily curve with today marked. */
export function OutbreakArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <defs>
        <EdgeFade id="outbreak-fade" />
      </defs>
      <WorldMap borders>
        {SHADE.map(([d, level]) => (
          <path key={d.slice(0, 24)} d={d} fill={C.pink} fillOpacity={level} />
        ))}
        {LINKS.map((d) => (
          <path key={d} d={d} fill="none" stroke={C.pink} strokeOpacity="0.5" strokeWidth="0.9" />
        ))}
        {LINKS.map((d, i) => (
          <Mover key={d} d={d} color="#ffe1ec" at={[40, 62, 28, 50, 70, 35][i]} seconds={[4.2, 5.4, 4.8, 3.8, 6.2, 3.2][i]} length={7} size={1.5} />
        ))}
        <Ripple at={at.frankfurt} r={9} color={C.pink} seconds={2.8} />
        {CASES.map(([p, r]) => (
          <circle key={`${p}`} cx={p[0]} cy={p[1]} r={r} fill={C.pink} fillOpacity="0.16" stroke={C.pink} strokeOpacity="0.9" strokeWidth="0.8" />
        ))}
        <circle cx={at.frankfurt[0]} cy={at.frankfurt[1]} r="1.1" fill="#ffffff" />
      </WorldMap>

      <g mask="url(#outbreak-fade)">
        <line x1="8" x2="184" y1="107.5" y2="107.5" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.5" />
        {DAYS.map((v, i) => (
          <rect key={i} x={fix(10 + i * BAR)} y={fix(107 - v * 0.95)} width={fix(BAR - 1)} height={fix(v * 0.95)} rx="0.3" fill={i > TODAY ? C.lavender : C.pink} fillOpacity={i > TODAY ? 0.18 : 0.6} />
        ))}
        <polyline points={AVERAGE} fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.9" strokeLinejoin="round" />
        <g className="dash-scroll" style={SCRUB}>
          <line x1={TODAY_X} x2={TODAY_X} y1="89" y2="108" stroke={C.amber} strokeWidth="0.7" />
          <circle cx={TODAY_X} cy="89" r="1.2" fill={C.amber} />
        </g>
      </g>
    </Art>
  );
}
