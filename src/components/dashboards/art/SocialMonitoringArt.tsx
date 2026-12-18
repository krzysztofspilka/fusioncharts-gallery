import type { CSSProperties } from "react";

/**
 * Tile art for Social Media Monitoring: a stacked mention stream drifting past an
 * expected band, with a flag where each spike starts and a small sentiment ring.
 * The stream repeats every 192 px and is drawn twice, so the scroll loops cleanly.
 */

const PERIOD = 192;
const BASE = 84;
const SPIKES = [
  { at: 44, height: 40, halfLife: 9, color: "#ff6b9d" },
  { at: 140, height: 22, halfLife: 6, color: "#3dd68c" },
];

function lift(local: number): number {
  let y = 0;
  for (const s of SPIKES) {
    const d = local - s.at;
    if (d < 0) continue;
    y += d < 7 ? s.height * (1 - (1 - d / 7) ** 2) : s.height * 0.5 ** ((d - 7) / s.halfLife);
  }
  return y;
}

const wobble = (x: number) => 1.6 * Math.sin((2 * Math.PI * 5 * x) / PERIOD) + Math.sin((2 * Math.PI * 11 * x) / PERIOD + 0.7);

const XS = Array.from({ length: (PERIOD * 2) / 4 + 1 }, (_, i) => i * 4);
const lower = XS.map((x) => [x, BASE + 6 - wobble(x) * 0.5 - lift(x % PERIOD) * 0.45] as const);
const upper = XS.map((x) => [x, BASE - 4 - wobble(x) - lift(x % PERIOD)] as const);
const pts = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => `${x},${y.toFixed(1)}`).join(" L");
const LOWER_AREA = `M${pts(lower)} L${PERIOD * 2},104 L0,104 Z`;
const UPPER_AREA = `M${pts(upper)} L${[...lower].reverse().map(([x, y]) => `${x},${y.toFixed(1)}`).join(" L")} Z`;
const TOP = upper.map(([x, y]) => `${x},${y.toFixed(1)}`).join(" ");
const FLAGS = [0, PERIOD].flatMap((o) => SPIKES.map((s) => ({ x: o + s.at, color: s.color })));

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `-${PERIOD}px`, animationDuration: "6s" };

const ring = (offset: number, length: number, color: string) => (
  <circle
    cx="168"
    cy="20"
    r="9"
    fill="none"
    stroke={color}
    strokeWidth="3.5"
    strokeDasharray={`${length} ${56.5 - length}`}
    strokeDashoffset={-offset}
    transform="rotate(-90 168 20)"
  />
);

export function SocialMonitoringArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="social-monitoring-edge" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="social-monitoring-mask">
          <rect width="192" height="112" fill="url(#social-monitoring-edge)" />
        </mask>
      </defs>

      <rect x="0" y="66" width="192" height="16" fill="#b9a8ff" opacity="0.07" />
      <line x1="0" x2="192" y1="66" y2="66" stroke="#b9a8ff" strokeOpacity="0.35" strokeDasharray="3 4" />
      <line x1="0" x2="192" y1="82" y2="82" stroke="#b9a8ff" strokeOpacity="0.35" strokeDasharray="3 4" />

      <g mask="url(#social-monitoring-mask)">
        <g className="dash-scroll" style={SCROLL}>
          <path d={LOWER_AREA} fill="#5fdcc0" opacity="0.32" />
          <path d={UPPER_AREA} fill="#8a6cff" opacity="0.42" />
          <polyline points={TOP} fill="none" stroke="#b9a8ff" strokeWidth="1.6" strokeLinejoin="round" />
          {FLAGS.map((f) => (
            <g key={f.x}>
              <line x1={f.x} x2={f.x} y1="38" y2="104" stroke={f.color} strokeOpacity="0.75" strokeDasharray="3 3" strokeWidth="1.2" />
              <rect x={f.x + 2} y="34" width="18" height="6" rx="2" fill={f.color} opacity="0.85" />
            </g>
          ))}
        </g>
      </g>

      <circle cx="168" cy="20" r="9" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="3.5" />
      {ring(0, 24, "#3dd68c")}
      {ring(25.5, 19, "#5b8def")}
      <g className="dash-blink">{ring(46, 9.5, "#ff6b9d")}</g>

      <circle className="dash-ripple" cx="14" cy="14" r="7" fill="none" stroke="#5fdcc0" strokeWidth="1" />
      <circle cx="14" cy="14" r="2.5" fill="#5fdcc0" />
    </svg>
  );
}
