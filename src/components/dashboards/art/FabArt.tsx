import type { CSSProperties } from "react";

/** A wafer of dies: passing dies in teal, an edge ring of failing dies in amber and pink. */
const GRID = 14;
const PITCH = 6;
const CX = 50;
const CY = 56;
const R = 41;

const DIES = (() => {
  const out: { x: number; y: number; fail: string | null; blink: boolean }[] = [];
  for (let gy = 0; gy < GRID; gy++)
    for (let gx = 0; gx < GRID; gx++) {
      const x = CX - (GRID * PITCH) / 2 + gx * PITCH;
      const y = CY - (GRID * PITCH) / 2 + gy * PITCH;
      const d = Math.hypot(x + 2.5 - CX, y + 2.5 - CY);
      if (d > R) continue;
      const n = (gx * 37 + gy * 61 + gx * gy * 7) % 11;
      const edge = d / R > 0.8;
      const fail = edge && n < 7 ? (n % 3 === 0 ? "#ff6b9d" : "#f5a623") : n === 0 && gx % 4 === 1 ? "#b9a8ff" : null;
      out.push({ x, y, fail, blink: edge && fail !== null && n % 2 === 0 });
    }
  return out;
})();

/** An SPC trace: steady inside its limits, then seven lots climbing through the upper limit. */
const LEFT = 108;
const STEP = 6.2;
const VALUES = [0.2, -0.6, 0.5, -0.3, 0.1, -0.7, 0.4, -0.5, -0.4, 0.2, 0.8, 1.4, 2.0, 2.6, 3.3];
const MEAN = 44;
const SIGMA = 6;
const POINTS = VALUES.map((v, i) => ({ x: LEFT + i * STEP, y: MEAN - v * SIGMA }));
const LINE = POINTS.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
const LAST = POINTS[POINTS.length - 1];

/** Tool health: chambers of one bay, one of them warming. */
const CELLS = Array.from({ length: 24 }, (_, i) => ({ c: i % 8, r: Math.floor(i / 8) }));
const HOT = 13;

/** A probe sweep that crosses the wafer left to right. */
const sweep: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `${2 * R + 16}px`, animationDuration: "3.6s", animationDelay: "0s" };

const heat: CSSProperties & Record<"--heat-a" | "--heat-b", string> = { "--heat-a": "#5b8def", "--heat-b": "#ff6b9d", animationDuration: "4.8s", animationDelay: "0s" };

export function FabArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="semiconductor-fab-wafer">
          <circle cx={CX} cy={CY} r={R + 1.5} />
        </clipPath>
        <linearGradient id="semiconductor-fab-sweep" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5fdcc0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#5fdcc0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#5fdcc0" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx={CX} cy={CY} r={R + 3} fill="#5fdcc0" fillOpacity="0.05" stroke="#b9a8ff" strokeOpacity="0.5" strokeWidth="1" />
      <g clipPath="url(#semiconductor-fab-wafer)">
        {DIES.map((d, i) => (
          <rect
            key={i}
            className={d.blink ? "dash-blink" : undefined}
            style={d.blink ? { animationDuration: "2.4s", animationDelay: `${-((i * 370) % 2400)}ms` } : undefined}
            x={d.x}
            y={d.y}
            width="5"
            height="5"
            rx="0.8"
            fill={d.fail ?? "#5fdcc0"}
            fillOpacity={d.fail ? 0.9 : 0.38}
          />
        ))}
        <g className="dash-scroll" style={sweep}>
          <rect x={CX - R - 14} y={CY - R - 2} width="12" height={2 * R + 4} fill="url(#semiconductor-fab-sweep)" />
        </g>
      </g>
      <circle cx={CX} cy={CY + R + 3} r="2.4" fill="#0c0b14" stroke="#b9a8ff" strokeOpacity="0.5" strokeWidth="1" />

      <line x1={LEFT - 2} x2="186" y1={MEAN - 3 * SIGMA} y2={MEAN - 3 * SIGMA} stroke="#ff6b9d" strokeOpacity="0.75" strokeWidth="1" strokeDasharray="3 2.5" />
      <line x1={LEFT - 2} x2="186" y1={MEAN} y2={MEAN} stroke="#b9a8ff" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="1.5 2.5" />
      <line x1={LEFT - 2} x2="186" y1={MEAN + 3 * SIGMA} y2={MEAN + 3 * SIGMA} stroke="#ff6b9d" strokeOpacity="0.75" strokeWidth="1" strokeDasharray="3 2.5" />
      <polyline className="dash-draw" style={{ animationDuration: "4.4s", animationDelay: "0s" }} points={LINE} fill="none" stroke="#8a6cff" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      {POINTS.slice(-7, -1).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="1.6" fill="#f5a623" />
      ))}
      <circle className="dash-ripple" style={{ animationDuration: "2.2s", animationDelay: "-0.4s" }} cx={LAST.x} cy={LAST.y} r="7" fill="none" stroke="#ff6b9d" strokeWidth="1.2" />
      <circle className="dash-pulse" style={{ animationDuration: "2.2s", animationDelay: "0s" }} cx={LAST.x} cy={LAST.y} r="2.6" fill="#ff6b9d" />

      {CELLS.map(({ c, r }, i) => (
        <rect
          key={i}
          className={i === HOT ? "dash-heat" : undefined}
          style={i === HOT ? heat : undefined}
          x={LEFT + c * 9.6}
          y={78 + r * 8.6}
          width="8"
          height="7"
          rx="1.4"
          fill={i === HOT ? "#ff6b9d" : (c * 5 + r * 3) % 7 === 0 ? "#3dd68c" : "#5b8def"}
          fillOpacity={i === HOT ? 0.95 : (c + r) % 3 === 0 ? 0.55 : 0.32}
        />
      ))}
    </svg>
  );
}
