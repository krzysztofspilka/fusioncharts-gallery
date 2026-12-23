import { GULF } from "./geo";
import { Art, C, INK, Land, Region } from "./kit";

/**
 * States by their highest alert, in the colours forecasters use: hurricane warning red, hurricane watch pink and
 * tropical storm warning blue. The tropical storm watch in yellow is drawn on the coast alone.
 */
const ALERTS: [keyof typeof GULF.states, string, number][] = [
  ["LA", C.pink, 0.32],
  ["MS", C.blue, 0.3],
  ["TX", C.pink, 0.08],
];

/** Past positions, coloured by strength as the storm grew: tropical storm, hurricane, then major hurricane. */
const STRENGTH = [C.teal, C.teal, C.yellow, C.amber, C.amber, C.pink, C.pink];
const NOW = GULF.past[GULF.past.length - 1];

/** One arm of the hurricane symbol; the second is the same arm turned half a circle. */
const ARM = "M-0.9 -1.9C-1.9 -4.4 -4.1 -5.6 -6.2 -5.3C-4.6 -4.5 -3.2 -3.1 -2.3 -0.7Z";

/** Hurricane Advisory Tracker: the forecast cone, coastal warnings and the storm's track into the Gulf coast. */
export function HurricaneTrackerArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <Land d={GULF.land} />
      {Object.entries(GULF.states).map(([code, d]) => (
        <Land key={code} d={d} />
      ))}
      {ALERTS.map(([code, color, level]) => (
        <Region key={code} d={GULF.states[code]} color={color} level={level} />
      ))}

      <path d={GULF.cone} fill="#ffffff" fillOpacity="0.07" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.7" strokeLinejoin="round" />

      {/* Coastal alerts, stretch by stretch: warnings solid, watches dashed. */}
      <path d={GULF.coast.hurricaneWarning} fill="none" stroke={C.pink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={GULF.coast.hurricaneWatch} fill="none" stroke={C.pink} strokeWidth="1.3" strokeDasharray="1.6 1.2" strokeLinejoin="round" />
      <path d={GULF.coast.stormWarning} fill="none" stroke={C.blue} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d={GULF.coast.stormWatch} fill="none" stroke={C.yellow} strokeWidth="1.2" strokeDasharray="1.6 1.2" strokeLinejoin="round" />

      <path d={GULF.pastLine} fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1" />
      <path d={GULF.forecastLine} fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1" strokeDasharray="1.8 1.4" />
      {GULF.past.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.9" fill={STRENGTH[i]} stroke={INK} strokeWidth="0.7" />
      ))}
      {GULF.forecast.slice(1).map(([x, y], i) => (
        <circle key={i} className="dash-blink" style={{ animationDuration: "2.4s", animationDelay: `${-i * 0.4}s` }} cx={x} cy={y} r="1.8" fill={INK} stroke="#ffffff" strokeWidth="0.9" />
      ))}

      {/* Tropical-storm and hurricane-force winds around the centre, and the storm itself. */}
      <circle className="dash-flow" style={{ animationDuration: "3s" }} cx={NOW[0]} cy={NOW[1]} r="13" fill="none" stroke={C.amber} strokeOpacity="0.7" strokeWidth="0.5" />
      <circle cx={NOW[0]} cy={NOW[1]} r="8.5" fill={C.pink} fillOpacity="0.08" stroke={C.pink} strokeOpacity="0.8" strokeWidth="0.5" />
      <g transform={`translate(${NOW[0]} ${NOW[1]}) scale(1.25)`}>
        <g className="dash-spin" style={{ animationDuration: "2.6s", animationDirection: "reverse", transformOrigin: "0px 0px" }}>
          <g fill="#f1edff" stroke={INK} strokeWidth="0.4" strokeLinejoin="round">
            <path d={ARM} />
            <path d={ARM} transform="rotate(180)" />
            <circle r="2.5" />
          </g>
          <circle r="1" fill={C.pink} />
        </g>
      </g>
    </Art>
  );
}
