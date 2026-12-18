import type { CSSProperties } from "react";

// One 96px period of the stream, drawn three times so the slow scroll loops without a seam.
const HEIGHTS = [34, 39, 31, 44, 36, 49, 40, 35, 46, 38, 52, 43, 34, 47, 39, 42];
const FLAG = 10;
const STEP = 6;
const BASE = 104;

const BARS = [0, 96, 192].flatMap((offset) => HEIGHTS.map((h, i) => ({ x: offset + i * STEP + 1.5, h, flag: i === FLAG })));

const FLAG_X = FLAG * STEP + 3;
const APPROVAL = Array.from({ length: 73 }, (_, i) => {
  const x = i * 4;
  const local = x % 96;
  const dip = 5 * Math.exp(-((local - FLAG_X) ** 2) / 60);
  const y = 27 + 0.9 * Math.sin((2 * Math.PI * x) / 96) + 0.5 * Math.sin((2 * Math.PI * x) / 32 + 0.6) + dip;
  return `${x},${y.toFixed(1)}`;
}).join(" ");

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px" };

export function PaymentsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="payments-fraud-edge" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.88" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="payments-fraud-mask">
          <rect width="192" height="112" fill="url(#payments-fraud-edge)" />
        </mask>
        <linearGradient id="payments-fraud-bar" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8a6cff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      {[56, 80].map((y) => (
        <line key={y} x1="0" x2="192" y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.06" />
      ))}
      <line x1="0" x2="192" y1="31" y2="31" stroke="#f5a623" strokeOpacity="0.5" strokeDasharray="3 3" />

      <g mask="url(#payments-fraud-mask)">
        <g className="dash-scroll" style={SCROLL}>
          {BARS.map((b) => (
            <rect key={b.x} x={b.x} y={BASE - b.h} width="3" height={b.h} rx="1" fill={b.flag ? "#ff6b9d" : "url(#payments-fraud-bar)"} opacity={b.flag ? 0.9 : 1} />
          ))}
          {BARS.filter((b) => b.flag).map((b) => (
            <g key={`flag-${b.x}`}>
              <circle className="dash-ripple" cx={b.x + 1.5} cy={BASE - b.h - 8} r="7" fill="none" stroke="#ff6b9d" strokeWidth="1" />
              <circle className="dash-blink" cx={b.x + 1.5} cy={BASE - b.h - 8} r="2.5" fill="#ff6b9d" />
            </g>
          ))}
          <polyline points={APPROVAL} fill="none" stroke="#5fdcc0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
