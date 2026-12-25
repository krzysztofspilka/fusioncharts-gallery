import type { CSSProperties } from "react";

/** Cars in their paint colors on the line, over a battery pack and the station times against takt. */
const PITCH = 52;
const PAINT = ["#6fb6ff", "#e879c9", "#e3c48a", "#4fbf83"];

const COLS = 10;
const ROWS = 3;
const CELLS = Array.from({ length: COLS * ROWS }, (_, i) => ({ c: i % COLS, r: Math.floor(i / COLS) }));
const ODD = 16;

const TAKT_Y = 74;
const BARS = [
  { h: 19, lost: 0, color: "#5b8def" },
  { h: 20, lost: 0, color: "#5b8def" },
  { h: 18, lost: 0, color: "#e879c9" },
  { h: 19, lost: 14, color: "#28d9c5" },
  { h: 20, lost: 0, color: "#9b85ff" },
  { h: 18, lost: 0, color: "#9b85ff" },
  { h: 19, lost: 0, color: "#a3cf4e" },
];

const line: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `${PITCH * PAINT.length}px`, animationDuration: "11s", animationDelay: "0s" };

function Car({ x, color }: { x: number; color: string }) {
  return (
    <g transform={`translate(${x} 18)`}>
      <path d="M2 17.5v-5.2q0-2 2-2.5l6.2-1.5 5.4-5.4Q17 1.5 19 1.5h7.4q2 0 3.3 1.5l4.2 5.4 4.4 1.2q1.7.5 1.7 2.3v5.6Z" fill={color} fillOpacity="0.9" />
      <path d="m13.2 8.6 4-4q.8-.8 2-.8h2.3v4.8Zm10.6 0V3.8h2.4q1 0 1.7.8l3 4Z" fill="#0c0b14" fillOpacity="0.75" />
      <circle cx="11" cy="17.6" r="3.6" fill="#0c0b14" stroke={color} strokeWidth="1.3" />
      <circle cx="31" cy="17.6" r="3.6" fill="#0c0b14" stroke={color} strokeWidth="1.3" />
    </g>
  );
}

export function EvArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {/* The conveyor scrolls left, so the cars are drawn facing that way. */}
      <g className="dash-scroll" style={line}>
        {[0, 1].flatMap((copy) => PAINT.map((color, i) => <Car key={`${copy}${i}`} x={(copy * PAINT.length + i) * PITCH + 5} color={color} />))}
      </g>
      <line x1="0" x2="192" y1="43.5" y2="43.5" stroke="#b9a8ff" strokeOpacity="0.5" strokeWidth="1.2" />
      <line x1="0" x2="192" y1="47" y2="47" stroke="#b9a8ff" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="3 5" />

      <rect x="10" y="61" width="86" height="36" rx="4" fill="#28d9c5" fillOpacity="0.07" stroke="#28d9c5" strokeOpacity="0.65" strokeWidth="1.2" />
      <rect x="96" y="73" width="3.5" height="12" rx="1.2" fill="#28d9c5" fillOpacity="0.65" />
      {CELLS.map(({ c, r }, i) => (
        <rect
          key={i}
          className={i === ODD ? "dash-blink" : undefined}
          style={i === ODD ? { animationDuration: "2.4s" } : undefined}
          x={14.5 + c * 7.8}
          y={65 + r * 9.6}
          width="6"
          height="8"
          rx="1.2"
          fill={i === ODD ? "#ff6b9d" : "#28d9c5"}
          fillOpacity={i === ODD ? 1 : 0.35 + ((i * 7) % 5) * 0.12}
        />
      ))}

      {BARS.map((b, i) => (
        <g key={i}>
          <rect x={112 + i * 10.4} y={97 - b.h} width="7" height={b.h} rx="1" fill={b.color} fillOpacity="0.85" />
          {b.lost > 0 && <rect className="dash-pulse" style={{ animationDuration: "2.6s" }} x={112 + i * 10.4} y={96 - b.h - b.lost} width="7" height={b.lost} rx="1" fill="#ff5d6c" />}
        </g>
      ))}
      <line x1="109" x2="186" y1={TAKT_Y} y2={TAKT_Y} stroke="#e8ebf2" strokeOpacity="0.8" strokeWidth="1.2" strokeDasharray="3 2.5" />
    </svg>
  );
}
