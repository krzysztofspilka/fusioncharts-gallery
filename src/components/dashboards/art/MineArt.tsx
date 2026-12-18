import type { CSSProperties } from "react";
import styles from "./MineArt.module.css";

/**
 * An open pit seen from above: benches, a spiral ramp, trucks driving round, a haul road
 * to the crusher and an ore train rolling to port. A fault on the ramp pulses in red.
 */
const CX = 74;
const CY = 50;
const SQUASH = 0.64;
const BENCHES = [58, 45, 32, 19];

/** A spiral ramp from the pit floor to the east rim, in the squashed pit space. */
const RAMP = (() => {
  const pts: string[] = [];
  for (let k = 0; k <= 24; k++) {
    const a = ((200 - (190 * k) / 24) * Math.PI) / 180;
    const r = 12 + (46 * k) / 24;
    pts.push(`${k ? "L" : "M"}${(CX + r * Math.cos(a)).toFixed(1)} ${(CY - r * Math.sin(a) * SQUASH).toFixed(1)}`);
  }
  return pts.join(" ");
})();

/** Loaded trucks on the second bench and empty ones on the third, by angle. */
const LOADED = [20, 105, 190, 280];
const EMPTY = [60, 175, 300];

const at = (r: number, deg: number) => ({ x: r * Math.cos((deg * Math.PI) / 180), y: r * Math.sin((deg * Math.PI) / 180) });

const WAGONS = Array.from({ length: 3 }, (_, block) => Array.from({ length: 9 }, (_, k) => 4 + block * 96 + k * 8)).flat();

export function MineArt({ className }: { className?: string }) {
  const fault = at(26.6, -140);
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="autonomous-mine-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#8a6cff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx={CX} cy={CY} rx="60" ry={60 * SQUASH} fill="url(#autonomous-mine-floor)" />

      <g transform={`translate(${CX} ${CY}) scale(1 ${SQUASH})`}>
        {BENCHES.map((r, i) => (
          <circle key={r} r={r} fill="none" stroke="#b9a8ff" strokeOpacity={0.16 + i * 0.07} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}

        <g className={styles.orbit}>
          {LOADED.map((deg) => {
            const p = at(45, deg);
            return <circle key={deg} cx={p.x} cy={p.y} r="3.1" fill="#5fdcc0" />;
          })}
        </g>
        <g className={styles.orbitBack}>
          {EMPTY.map((deg) => {
            const p = at(32, deg);
            return <circle key={deg} cx={p.x} cy={p.y} r="2.6" fill="none" stroke="#5b8def" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />;
          })}
        </g>

        {/* A truck in fault on the ramp, with a ring spreading from it. */}
        <circle className="dash-ripple" cx={fault.x} cy={fault.y} r="7" fill="none" stroke="#ff6b9d" strokeOpacity="0.8" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle cx={fault.x} cy={fault.y} r="3" fill="#ff6b9d" />
      </g>

      <path d={RAMP} fill="none" stroke="#5b8def" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />

      {/* The shovel on the pit floor, with a truck waiting at it. */}
      <rect x={CX - 3.5} y={CY - 3.5} width="7" height="7" fill="none" stroke="#e8ebf2" strokeWidth="1.6" />
      <path className="dash-blink" d={`M${CX + 9} ${CY - 3}l3 5h-6Z`} fill="#b9a8ff" />

      {/* Haul road from the rim to the crusher, with ore flowing along it. */}
      <path d="M132 46 C146 42 154 34 166 30" fill="none" stroke="#2a2f3c" strokeWidth="3" strokeLinecap="round" />
      <path className="dash-flow" d="M132 46 C146 42 154 34 166 30" fill="none" stroke="#5fdcc0" strokeOpacity="0.85" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M172 22l6 3.5v7l-6 3.5-6-3.5v-7Z" fill="#e8ebf2" />
      <path d="M132 58 C148 64 156 70 166 74" fill="none" stroke="#2a2f3c" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="174" cy="80" rx="13" ry="6" fill="none" stroke="#b9a8ff" strokeOpacity="0.35" strokeDasharray="2 2" />

      {/* Ore train on its way to port. */}
      <line x1="0" y1="103.5" x2="192" y2="103.5" stroke="#2a2f3c" strokeWidth="1" />
      <g className={styles.train}>
        {WAGONS.map((x, k) => (
          <rect key={x} x={x} y="99" width="6.4" height="3.6" rx="0.8" fill={k % 9 === 0 ? "#f5a623" : "#8a6cff"} style={{ opacity: k % 9 === 0 ? 1 : 0.85 } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}
