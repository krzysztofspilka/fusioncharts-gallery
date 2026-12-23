import type { CSSProperties } from "react";
import { WORLD } from "./geo";
import { Art, C, Dot, Mover, Ring, Ripple, WorldMap, arc, fix, type Pt } from "./kit";

const { at, lines } = WORLD;

/** The tile shows 08:00 UTC: Europe, Johannesburg and Mumbai trading, Asia closed for the day, the Americas asleep. */
const OPEN = [at.london, at.paris, at.frankfurt, at.johannesburg, at.mumbai];
const CLOSED = [at.newYork, at.toronto, at.saoPaulo, at.shanghai, at.hongKong, at.tokyo, at.sydney];

/** The trading day handed west from market to market. */
const CHAIN: Pt[] = [at.tokyo, at.hongKong, at.mumbai, at.frankfurt, at.london, at.newYork];
const HANDOVER = CHAIN.slice(1)
  .map((p, i) => arc(CHAIN[i], p, 5).replace(/^M[^Q]+/, i ? "" : `M${CHAIN[0][0]} ${CHAIN[0][1]}`))
  .join("");

/** Twilight in steps, from the edge of night to full dark. */
const NIGHT = [lines.night, lines.nightCivil, lines.nightNautical, lines.nightDeep];
const SUN = at.sun;
const WIDTH = WORLD.right - WORLD.left;

/** A day is 16 seconds: the night moves one world west, and the clock below moves one strip right. */
const DAY = 16;
const NIGHT_MOVE: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `${-WIDTH}px`, animationDuration: `${DAY}s` };

/** Sessions in UTC hours, a row per region: Tokyo with its lunch break, Mumbai, London and New York. */
const SESSIONS: [number, number, string][][] = [
  [[0, 2.5, C.amber], [3.5, 6.5, C.amber]],
  [[3.75, 10, C.pink]],
  [[8, 16.5, C.violet]],
  [[14.5, 21, C.teal]],
];
const HOUR = 176 / 24;
const NOW = fix(8 + 8 * HOUR);
const CLOCK: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "176px", animationDuration: `${DAY}s` };

/** Global Market Hours: night moving west over the exchanges, with the day's sessions underneath. */
export function FollowTheSunArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <defs>
        <clipPath id="follow-the-sun-world">
          <rect x={WORLD.left} y={WORLD.top} width={WIDTH} height={WORLD.bottom - WORLD.top} />
        </clipPath>
        <clipPath id="follow-the-sun-strip">
          <rect x="8" y="88" width="176" height="20" />
        </clipPath>
      </defs>
      <WorldMap>
        <g clipPath="url(#follow-the-sun-world)">
          <g className="dash-scroll" style={NIGHT_MOVE}>
            {[0, WIDTH].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                {NIGHT.map((d) => (
                  <path key={d.slice(0, 16)} d={d} fill="#04030a" fillOpacity="0.26" />
                ))}
                <path d={lines.terminator} fill="none" stroke={C.amber} strokeOpacity="0.6" strokeWidth="0.8" />
                <g stroke={C.amber} strokeOpacity="0.8" strokeWidth="0.5" strokeLinecap="round">
                  {Array.from({ length: 8 }, (_, i) => {
                    const a = (i * Math.PI) / 4;
                    return <line key={i} x1={fix(SUN[0] + 2.6 * Math.cos(a))} y1={fix(SUN[1] + 2.6 * Math.sin(a))} x2={fix(SUN[0] + 3.8 * Math.cos(a))} y2={fix(SUN[1] + 3.8 * Math.sin(a))} />;
                  })}
                </g>
                <circle cx={SUN[0]} cy={SUN[1]} r="1.6" fill={C.amber} />
              </g>
            ))}
          </g>
        </g>
        <path d={HANDOVER} fill="none" stroke={C.amber} strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="1.4 1.2" />
        <Mover d={HANDOVER} color={C.amber} at={58} seconds={DAY / 2} length={6} size={1.6} />
        {CLOSED.map((p) => (
          <Ring key={`${p}`} at={p} r={1.8} color={C.lavender} opacity={0.65} />
        ))}
        {[at.london, at.mumbai].map((p, i) => (
          <Ripple key={`r${p}`} at={p} r={5} color={C.teal} seconds={2.8} delay={i * 1.2} />
        ))}
        {OPEN.map((p) => (
          <Dot key={`${p}`} at={p} r={2.3} color={C.teal} />
        ))}
      </WorldMap>

      {/* The day's sessions in UTC, with a clock line at now. */}
      <g stroke="#ffffff" strokeOpacity="0.14" strokeWidth="0.5">
        {[0, 6, 12, 18, 24].map((h) => (
          <line key={h} x1={fix(8 + h * HOUR)} x2={fix(8 + h * HOUR)} y1="90" y2="107.5" strokeDasharray={h % 24 ? "0.8 1.2" : undefined} />
        ))}
      </g>
      {SESSIONS.flatMap((row, r) =>
        row.map(([from, to, color]) => <rect key={`${r}-${from}`} x={fix(8 + from * HOUR)} y={fix(91 + r * 4.2)} width={fix((to - from) * HOUR)} height="2.6" rx="1.3" fill={color} fillOpacity="0.75" />),
      )}
      <g clipPath="url(#follow-the-sun-strip)">
        <g className="dash-scroll" style={CLOCK}>
          {[NOW - 176, NOW].map((x) => (
            <g key={x}>
              <line x1={x} x2={x} y1="89" y2="108" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="0.6" />
              <path d={`M${x - 1.4} 88.6H${x + 1.4}L${x} 90.4Z`} fill="#ffffff" />
            </g>
          ))}
        </g>
      </g>
    </Art>
  );
}
