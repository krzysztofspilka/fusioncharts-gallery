import type { CSSProperties } from "react";

/** Three lines of a metro schematic on the 192 by 112 tile, drawn with 45° bends like a line diagram. */
const LINES: { d: string; color: string; stations: [number, number][] }[] = [
  {
    d: "M14 28 H90 L106 44 H178",
    color: "#5b8def",
    stations: [
      [14, 28],
      [38, 28],
      [62, 28],
      [86, 28],
      [118, 44],
      [140, 44],
      [160, 44],
      [178, 44],
    ],
  },
  {
    d: "M14 86 H58 L74 70 H178",
    color: "#8a6cff",
    stations: [
      [14, 86],
      [36, 86],
      [104, 70],
      [118, 70],
      [140, 70],
      [162, 70],
    ],
  },
  {
    d: "M50 8 V36 L118 104",
    color: "#ff6b9d",
    stations: [
      [50, 8],
      [66, 52],
      [98, 84],
    ],
  },
];

/** Interchanges where two lines meet. */
const HUBS: [number, number][] = [
  [50, 28],
  [84, 70],
];

/** Trains: which line, how far along it at rest (0 to 100), loop seconds. */
const TRAINS: [number, number, number][] = [
  [0, 18, 4.8],
  [0, 64, 4.8],
  [1, 30, 5.6],
  [1, 82, 5.6],
  [2, 40, 4.2],
];

const pass = (at: number, seconds: number): CSSProperties => ({
  strokeDashoffset: -at,
  animationDuration: `${seconds}s`,
  animationDelay: `${-(at / 100) * seconds}s`,
});

export function MetroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="metro-control-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6b9d" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff6b9d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Tracks, a soft wide stroke under a crisp one. */}
      {LINES.map((l) => (
        <path key={`w${l.d}`} d={l.d} fill="none" stroke={l.color} strokeOpacity="0.16" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {LINES.map((l) => (
        <path key={`t${l.d}`} d={l.d} fill="none" stroke={l.color} strokeOpacity="0.85" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      ))}

      {/* The incident: a tunnel section on the violet line, glowing and blinking, with a held train in it. */}
      <circle cx="129" cy="70" r="16" fill="url(#metro-control-glow)" />
      <circle className="dash-ripple" cx="129" cy="70" r="11" fill="none" stroke="#ff6b9d" strokeWidth="1" />
      <path className="dash-blink" d="M118 70 H140" stroke="#ff6b9d" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="125.5" y="66.5" width="7" height="7" rx="1.4" fill="#f5a623" stroke="#0c0b14" strokeWidth="1" />

      {/* Stations and interchanges. */}
      {LINES.flatMap((l) =>
        l.stations.map(([x, y]) => <circle key={`${l.color}${x}-${y}`} cx={x} cy={y} r="2.4" fill="#0c0b14" stroke={l.color} strokeWidth="1.3" />),
      )}
      {HUBS.map(([x, y]) => (
        <circle key={`h${x}-${y}`} cx={x} cy={y} r="3.4" fill="#0c0b14" stroke="#e8ebf2" strokeWidth="1.5" />
      ))}

      {/* Trains: short bright segments running along each line. */}
      {TRAINS.map(([li, at, seconds], k) => (
        <path
          key={`train${k}`}
          className="dash-pass"
          style={pass(at, seconds)}
          d={LINES[li].d}
          pathLength={100}
          fill="none"
          stroke={k % 2 ? "#5fdcc0" : "#3dd68c"}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* A small emergency panel: three lamps, one lit. */}
      <g transform="translate(150 92)">
        <rect x="-4" y="-6" width="34" height="14" rx="4" fill="#15131f" stroke="#2a2740" strokeWidth="1" />
        <circle cx="3" cy="1" r="2.6" fill="#3dd68c" />
        <circle cx="13" cy="1" r="2.6" fill="#f5a623" className="dash-blink" />
        <circle cx="23" cy="1" r="2.6" fill="#3a3f4e" />
      </g>
    </svg>
  );
}
