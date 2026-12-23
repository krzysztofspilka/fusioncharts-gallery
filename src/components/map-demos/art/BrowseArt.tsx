import { BROWSE, EUROPE } from "./geo";
import { Art, C, EuropeMap, INK, Label, Panel, Ripple, type EuropeCode } from "./kit";

/**
 * Europe's countries with a map inside, as the explorer shades them, and Germany, the one being opened. The countries
 * cut by the tile's faded edges stay plain land, so the fade reads as the map's edge.
 */
const EDGE = ["ma", "dz", "tn", "ru", "ua", "by", "tr", "cy", "cyn"];
const SHADE = Object.fromEntries(
  (Object.keys(EUROPE.countries) as EuropeCode[]).filter((c) => !EDGE.includes(c)).map((c) => [c, [C.violet, c === "de" ? 0.95 : 0.34] as const]),
);

/** The explorer's list of areas beside the map, each with its outline and a name. */
const ROWS = [
  ["fr", 22],
  ["de", 26],
  ["it", 18],
  ["no", 20],
  ["es", 16],
  ["gb", 24],
] as const;
const PICKED = 1;
const [CW, CH] = BROWSE.cell;

/** Map explorer: a trail over Europe with Germany picked, and the list of areas that open a deeper map. */
export function BrowseArt({ className }: { className?: string }) {
  const [gx, gy] = EUROPE.at.DE;
  const top = (i: number) => 31 + i * 11.5;
  return (
    <Art className={className}>
      {/* The trail: World, Europe, then the map being opened. */}
      <Label x={9} y={10.5}>
        World
      </Label>
      <Label x={28} y={10.5}>
        ›
      </Label>
      <Label x={33} y={10.5}>
        Europe
      </Label>
      <Label x={55} y={10.5}>
        ›
      </Label>
      <Label x={60} y={10.5} color="#ffffff">
        Germany
      </Label>

      <EuropeMap id="browse-europe" x={4} y={15} shade={SHADE}>
        <path d={EUROPE.countries.de} fill="none" stroke={C.lavender} strokeWidth="0.8" strokeLinejoin="round" />
        <Ripple at={[gx, gy]} r={7} color={C.lavender} seconds={2.4} />
        {/* The pointer, resting on Germany. */}
        <path d={`M${gx + 1} ${gy + 1}l0 7.5 2-1.9 1.4 3.1 1.3-.6-1.4-3 2.8-.2z`} fill="#ffffff" stroke={INK} strokeWidth="0.6" strokeLinejoin="round" />
      </EuropeMap>

      {/* The list beside the map: each area with a map inside, one picked. */}
      <Panel x={120} y={16} w={66} h={90} />
      <rect x="126" y="21.5" width="26" height="2.2" rx="1.1" fill="#ffffff" fillOpacity="0.4" />
      {ROWS.map(([code, width], i) => (
        <g key={code} transform={`translate(124 ${top(i)})`}>
          {i === PICKED && (
            <rect className="dash-blink" style={{ animationDuration: "2.4s" }} x="-1" y="-1.5" width="60" height="10" rx="2.5" fill={C.violet} fillOpacity="0.22" stroke={C.violet} strokeOpacity="0.8" strokeWidth="0.6" />
          )}
          <path transform={`translate(0.5 0) scale(${7 / CW} ${7 / CH})`} d={BROWSE.shapes[code]} fill={C.violet} fillOpacity={i === PICKED ? 0.95 : 0.55} />
          <rect x="11" y="2.4" width={width} height="2.2" rx="1.1" fill="#ffffff" fillOpacity={i === PICKED ? 0.55 : 0.22} />
          <path d="M53 1.8l1.6 1.7-1.6 1.7" fill="none" stroke="#ffffff" strokeOpacity={i === PICKED ? 0.7 : 0.25} strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </Art>
  );
}
