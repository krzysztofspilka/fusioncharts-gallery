import type { CSSProperties } from "react";

/** The data hall: rows of racks seen from above, coloured by power. */
const COLS = 14;
const ROWS = 6;
const CELL = { w: 10, h: 7, gap: 2.2 };
const LEFT = (192 - (COLS * CELL.w + (COLS - 1) * CELL.gap)) / 2;
const TOP = 8;

const WATCH = { c: 10, r: 1 };
const FAILED = { c: 4, r: 3 };

const RACKS = Array.from({ length: ROWS * COLS }, (_, i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  // A fixed pseudo-random load so the floor has texture without changing between renders.
  const load = 0.35 + (((c * 37 + r * 61 + c * r * 13) % 23) / 23) * 0.65;
  return { c, r, x: LEFT + c * (CELL.w + CELL.gap), y: TOP + r * (CELL.h + CELL.gap), load };
});

const TWINKLE = [3, 18, 26, 33, 47, 59, 64, 71, 79];

/** One 96-unit stretch of hall power: every GPU computes, then waits on the network together. Drawn three times so the scroll loops. */
const STEP = 12;
const HIGH = 82;
const LOW = 95;
const TRACE = Array.from({ length: (288 / STEP) | 0 }, (_, i) => {
  const x = i * STEP;
  const dip = x + STEP * 0.72;
  return `${x},${HIGH} ${dip},${HIGH} ${dip + 1.2},${LOW} ${x + STEP - 1.2},${LOW} ${x + STEP},${HIGH}`;
}).join(" ");

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "6s" };

/** Racks that slowly warm up and cool down while the tile is hovered. */
const HEAT_TO = ["#f5a623", "#8a6cff", "#ff6b9d"];
const HEAT = new Map<number, string>([7, 15, 22, 30, 38, 45, 52, 60, 68, 77].map((i, n) => [i, HEAT_TO[n % HEAT_TO.length]]));

function heatStyle(i: number): CSSProperties {
  return {
    ["--heat-a" as string]: "#5fdcc0",
    ["--heat-b" as string]: HEAT.get(i),
    animationDuration: `${9 + (i % 5)}s`,
    animationDelay: `${-((i * 1300) % 9000)}ms`,
  };
}

export function GpuArt({ className }: { className?: string }) {
  const at = (p: { c: number; r: number }) => RACKS[p.r * COLS + p.c];
  const watch = at(WATCH);
  const failed = at(FAILED);
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gpu-cluster-edge" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="gpu-cluster-mask">
          <rect width="192" height="112" fill="url(#gpu-cluster-edge)" />
        </mask>
        <linearGradient id="gpu-cluster-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5fdcc0" stopOpacity="0.28" />
          <stop offset="1" stopColor="#5fdcc0" stopOpacity="0" />
        </linearGradient>
      </defs>

      {RACKS.map((k, i) => (
        <rect
          key={i}
          className={HEAT.has(i) ? "dash-heat" : TWINKLE.includes(i) ? "dash-blink" : undefined}
          style={HEAT.has(i) ? heatStyle(i) : TWINKLE.includes(i) ? { animationDuration: "4.4s", animationDelay: `${-((i * 1700) % 3600)}ms` } : undefined}
          x={k.x}
          y={k.y}
          width={CELL.w}
          height={CELL.h}
          rx="1.4"
          fill={k.r === ROWS - 1 && k.c > 9 ? "#8a6cff" : "#5fdcc0"}
          fillOpacity={k === watch || k === failed ? 0 : 0.18 + k.load * 0.62}
        />
      ))}

      <rect className="dash-blink" style={{ animationDuration: "2.8s" }} x={watch.x} y={watch.y} width={CELL.w} height={CELL.h} rx="1.4" fill="#f5a623" />

      <rect x={failed.x} y={failed.y} width={CELL.w} height={CELL.h} rx="1.4" fill="#ff6b9d" />
      {[0, 3].map((delay) => (
        <circle
          key={delay}
          className="dash-ripple"
          style={{ animationDelay: `${-(delay)}s`, animationDuration: "3.2s" }}
          cx={failed.x + CELL.w / 2}
          cy={failed.y + CELL.h / 2}
          r="16"
          fill="none"
          stroke="#ff6b9d"
          strokeWidth="1"
        />
      ))}

      <line x1="0" x2="192" y1="74" y2="74" stroke="#ff6b9d" strokeOpacity="0.45" strokeDasharray="3 3" />
      <line x1="0" x2="192" y1="104" y2="104" stroke="#ffffff" strokeOpacity="0.07" />

      <g mask="url(#gpu-cluster-mask)">
        <g className="dash-scroll" style={SCROLL}>
          <polygon points={`0,104 ${TRACE} 288,104`} fill="url(#gpu-cluster-fill)" />
          <polyline points={TRACE} fill="none" stroke="#5fdcc0" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
