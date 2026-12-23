import type { CSSProperties } from "react";
import { WORLD } from "./geo";
import { Art, C, Dot, EdgeFade, INK, Ring, WorldMap, travel } from "./kit";

const { at, lines } = WORLD;

/** Cities inside the footprint see the pass; the rest wait for a later orbit. */
const VISIBLE = [at.madrid, at.paris];
const WAITING = [at.london, at.newYork, at.houston, at.tokyo, at.sydney, at.saoPaulo, at.moscow, at.johannesburg];

/** Altitude over 30 days: slow decay, then a reboost burn, drawn three periods wide so the scroll loops. */
const ALTITUDE = [0, 48, 96, 144, 192, 240]
  .flatMap((o) => [
    [o, 92.5],
    [o + 44, 100.5],
    [o + 46, 92.5],
  ])
  .map(([x, y]) => `${x},${y}`)
  .join(" ");
const BURNS = [44, 92, 140, 188, 236, 284];
const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "8s" };

/** Satellite Ground Track: the last orbit solid, the next dashed, and the station with the ground that can see it. */
export function SpaceStationArt({ className }: { className?: string }) {
  const station = travel(lines.trackPass, 50, 18);
  return (
    <Art className={className}>
      <defs>
        <EdgeFade id="space-station-fade" />
      </defs>
      <WorldMap>
        <path d={lines.night} fill="#04030a" fillOpacity="0.35" />
        <path d={lines.trackLast} fill="none" stroke={C.teal} strokeOpacity="0.85" strokeWidth="1.3" strokeLinejoin="round" />
        <path d={lines.trackNext} fill="none" stroke={C.lavender} strokeOpacity="0.6" strokeWidth="0.9" strokeDasharray="2.4 1.8" />
        {WAITING.map((p) => (
          <Ring key={`${p}`} at={p} r={1.3} color={C.lavender} opacity={0.55} />
        ))}
        {VISIBLE.map((p) => (
          <Dot key={`${p}`} at={p} r={1.5} color={C.teal} />
        ))}
        {/* The station and its footprint, drawn about the origin and carried along the track. */}
        <g className={station.className} style={station.style}>
          <circle r="10" fill={C.teal} fillOpacity="0.08" stroke={C.teal} strokeOpacity="0.6" strokeWidth="0.5" strokeDasharray="1.2 0.9" />
          <rect x="-3.6" y="-0.7" width="2.4" height="1.4" rx="0.2" fill={C.lavender} />
          <rect x="1.2" y="-0.7" width="2.4" height="1.4" rx="0.2" fill={C.lavender} />
          <circle r="1.8" fill="#ffffff" stroke={INK} strokeWidth="0.7" />
        </g>
      </WorldMap>

      <g mask="url(#space-station-fade)">
        <line x1="8" x2="184" y1="104" y2="104" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="0.5" strokeDasharray="1 1.5" />
        <g className="dash-scroll" style={SCROLL}>
          <polyline points={ALTITUDE} fill="none" stroke={C.violet} strokeWidth="1.3" strokeLinejoin="round" />
          {BURNS.map((x) => (
            <path key={x} d={`M${x + 1} 89.5l1.4 2.2h-2.8z`} fill={C.amber} />
          ))}
        </g>
      </g>
    </Art>
  );
}
