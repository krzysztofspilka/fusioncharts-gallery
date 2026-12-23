import type { CSSProperties } from "react";
import { US } from "./geo";
import { Art, C, INK, Panel, UsMap, type Pt, type StateCode } from "./kit";

const { at } = US;

/** Eight territories, each a run of neighbouring states. */
const TERRITORIES: [string, StateCode[]][] = [
  [C.teal, ["WA", "OR", "CA", "NV"]],
  [C.blue, ["ID", "MT", "WY", "UT", "CO", "AZ", "NM"]],
  [C.violet, ["ND", "SD", "NE", "KS", "MN", "IA", "MO"]],
  [C.amber, ["TX", "OK", "AR", "LA"]],
  [C.lavender, ["WI", "IL", "MI", "IN", "OH"]],
  [C.green, ["MS", "AL", "GA", "FL", "TN", "SC"]],
  [C.pink, ["KY", "WV", "VA", "NC", "MD", "DE", "DC", "PA"]],
  [C.yellow, ["NY", "NJ", "CT", "RI", "MA", "VT", "NH", "ME"]],
];
const COLOR = Object.fromEntries(TERRITORIES.flatMap(([color, states]) => states.map((s) => [s, color]))) as Record<StateCode, string>;

/** The state being handed over on hover, from the Central territory to the Great Lakes. */
const MOVING: StateCode = "IA";

/** Reps at their home base, each with a dashed line to their farthest key account. */
const REPS: [Pt, Pt][] = [
  [at.seattle, at.sanFrancisco],
  [at.denver, at.phoenix],
  [at.kansasCity, at.minneapolis],
  [at.dallas, at.houston],
  [at.chicago, at.detroit],
  [at.atlanta, at.miami],
  [at.washington, at.charlotte],
  [at.newYork, at.boston],
];

/** Key accounts, as circles sized by revenue. */
const ACCOUNTS: [Pt, number][] = [
  [at.losAngeles, 3.4], [at.sanFrancisco, 2.6], [at.phoenix, 2], [at.houston, 3], [at.minneapolis, 2.2], [at.detroit, 2.2],
  [at.miami, 2.4], [at.charlotte, 1.8], [at.boston, 2.4], [at.saltLakeCity, 1.6], [at.nashville, 1.8], [at.omaha, 1.5],
];

/** Each territory's potential against target: the band is 10% either side. */
const POTENTIAL = [0.86, 0.6, 0.66, 0.98, 0.54, 0.74, 0.62, 0.9];

const S = 0.76;
const K = 1 / S;

/** Sales Territory Planner: states coloured by territory, reps and accounts, and every territory against target. */
export function SalesTerritoriesArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <UsMap
        x={4}
        y={18}
        s={S}
        fill={(state) =>
          state === MOVING
            ? { color: COLOR[state], level: 0.45, className: "dash-heat", style: { "--heat-a": C.violet, "--heat-b": C.lavender, animationDuration: "3.2s" } as CSSProperties }
            : { color: COLOR[state], level: 0.42 }
        }
      >
        {REPS.map(([rep, far]) => (
          <line key={`${rep}`} x1={rep[0]} y1={rep[1]} x2={far[0]} y2={far[1]} stroke="#ffffff" strokeOpacity="0.55" strokeWidth={0.5 * K} strokeDasharray={`${1.4 * K} ${1.2 * K}`} />
        ))}
        {ACCOUNTS.map(([p, r]) => (
          <circle key={`${p}`} cx={p[0]} cy={p[1]} r={r * K * 0.8} fill="#ffffff" fillOpacity="0.14" stroke="#ffffff" strokeOpacity="0.75" strokeWidth={0.5 * K} />
        ))}
        {REPS.map(([[x, y]]) => (
          // A rep: a head and shoulders, standing on their home base.
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${K})`}>
            <path d="M-2 1.4a2 2 0 0 1 4 0Z" fill="#ffffff" stroke={INK} strokeWidth="0.5" />
            <circle cy="-1.4" r="1.25" fill="#ffffff" stroke={INK} strokeWidth="0.5" />
          </g>
        ))}
      </UsMap>

      <Panel x={134} y={8} w={54} h={96} />
      {TERRITORIES.map(([color], i) => {
        const y = 15 + i * 11;
        return (
          <g key={color}>
            <rect x="139" y={y} width="3.4" height="3.4" rx="0.8" fill={color} fillOpacity="0.85" />
            <rect x="145" y={y + 0.4} width="38" height="2.6" rx="1.3" fill="#ffffff" fillOpacity="0.05" />
            <rect x={145 + 38 * 0.7} y={y - 0.6} width={38 * 0.2} height="4.6" rx="0.8" fill="#ffffff" fillOpacity="0.08" />
            <rect className="dash-grow" style={{ animationDuration: "3s", animationDelay: `${-i * 0.37}s` }} x="145" y={y + 0.4} width={38 * POTENTIAL[i]} height="2.6" rx="1.3" fill={color} fillOpacity="0.85" />
            <line x1={145 + 38 * 0.8} x2={145 + 38 * 0.8} y1={y - 1} y2={y + 4.4} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.6" />
          </g>
        );
      })}
    </Art>
  );
}
