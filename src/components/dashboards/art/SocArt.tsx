import type { CSSProperties } from "react";

// A ragged ATT&CK-style matrix: tactics as columns, techniques as cells.
const HEIGHTS = [3, 2, 4, 5, 5, 4, 5, 4, 3, 4];
const LEVEL = [
  [1, 0, 2],
  [0, 0],
  [2, 3, 1, 0],
  [3, 1, 0, 2, 1],
  [1, 2, 0, 0, 1],
  [2, 0, 1, 0],
  [0, 1, 0, 0, 2],
  [1, 0, 3, 1],
  [2, 0, 1],
  [3, 1, 0, 1],
];
/** Cells with no detection, drawn hatched. */
const GAPS = new Set(["1-0", "1-1", "4-3", "6-2", "6-3", "8-1", "5-3"]);
/** The attack path, lit one cell after another. */
const CHAIN: [number, number][] = [
  [2, 0],
  [3, 1],
  [5, 1],
  [7, 2],
  [9, 0],
];

const X0 = 14;
const Y0 = 14;
const W = 14;
const H = 9;
const GX = 3;
const GY = 3;
const FILL = ["#221f3d", "#3a3278", "#5b4bb3", "#8a6cff"];

const cx = (c: number) => X0 + c * (W + GX) + W / 2;
const cy = (r: number) => Y0 + r * (H + GY) + H / 2;

const PATH = CHAIN.map(([c, r], i) => `${i ? "L" : "M"}${cx(c)} ${cy(r)}`).join(" ");

// Ingestion bands repeat every 96px and are drawn 288px wide, so the slow scroll loops without a seam.
const WAVE = (amp: number, base: number, phase: number) =>
  Array.from({ length: 73 }, (_, i) => {
    const x = i * 4;
    const y = base - amp * (0.55 + 0.25 * Math.sin((2 * Math.PI * x) / 96 + phase) + 0.2 * Math.sin((2 * Math.PI * x) / 32 + phase * 2));
    return `${x},${y.toFixed(1)}`;
  }).join(" ");

const BANDS = [
  { color: "#8a6cff", top: WAVE(9, 104, 0), alpha: 0.55 },
  { color: "#5fdcc0", top: WAVE(7, 96, 1.3), alpha: 0.5 },
  { color: "#5b8def", top: WAVE(5, 90, 2.1), alpha: 0.45 },
];

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "6s" };

export function SocArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <pattern id="security-ops-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="4" fill="#15131f" />
          <line x1="0" y1="0" x2="0" y2="4" stroke="#3b3658" strokeWidth="1.4" />
        </pattern>
        <linearGradient id="security-ops-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="security-ops-mask">
          <rect width="192" height="112" fill="url(#security-ops-fade)" />
        </mask>
      </defs>

      {HEIGHTS.map((rows, c) =>
        Array.from({ length: rows }, (_, r) => {
          const gap = GAPS.has(`${c}-${r}`);
          return (
            <rect
              key={`${c}-${r}`}
              x={X0 + c * (W + GX)}
              y={Y0 + r * (H + GY)}
              width={W}
              height={H}
              rx="1.5"
              fill={gap ? "url(#security-ops-hatch)" : FILL[LEVEL[c][r] ?? 0]}
              stroke={gap ? "#2c2843" : "none"}
              strokeWidth="0.6"
            />
          );
        }),
      )}

      <path className="dash-draw" d={PATH} fill="none" stroke="#ff6b9d" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ animationDuration: "4.8s" }} />
      {CHAIN.map(([c, r], i) => (
        <g key={`${c}-${r}`}>
          <rect
            className="dash-blink"
            style={{ animationDuration: "4.8s", animationDelay: `${-(i * 1.6)}s` }}
            x={X0 + c * (W + GX)}
            y={Y0 + r * (H + GY)}
            width={W}
            height={H}
            rx="1.5"
            fill="#ff6b9d"
          />
        </g>
      ))}
      <circle className="dash-ripple" style={{ animationDuration: "3.2s" }} cx={cx(9)} cy={cy(0)} r="8" fill="none" stroke="#ff6b9d" strokeOpacity="0.6" />

      <g mask="url(#security-ops-mask)">
        <g className="dash-scroll" style={SCROLL}>
          {BANDS.map((b) => (
            <polygon key={b.color} points={`0,112 ${b.top} 288,112`} fill={b.color} fillOpacity={b.alpha} />
          ))}
        </g>
      </g>
    </svg>
  );
}
