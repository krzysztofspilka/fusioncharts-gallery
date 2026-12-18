const COAST = "M18 0 C22 14 20 22 30 34 C40 46 44 52 58 62 C72 72 78 84 96 92 C112 99 122 104 134 112";
const LAND = `${COAST} L192 112 L192 0 Z`;
const FAULT = "M44 6 C60 26 74 40 92 54 C110 68 128 82 150 106";
const EPI = { x: 98, y: 58 };

const QUAKES: [number, number, number, string][] = [
  [52, 18, 1.6, "#8a6cff"],
  [64, 30, 2.2, "#8a6cff"],
  [78, 42, 1.4, "#f5a623"],
  [112, 70, 2, "#f5a623"],
  [124, 80, 1.5, "#ff6b9d"],
  [104, 62, 1.8, "#ff6b9d"],
  [138, 94, 1.6, "#8a6cff"],
  [90, 50, 1.3, "#f5a623"],
];

const RINGS: [number, string][] = [
  [11, "#f5a623"],
  [21, "#f7d046"],
  [33, "#5fdcc0"],
];

/** One 96-unit stretch of a quiet seismograph trace with a small burst, drawn three times so the scroll loops. */
const TRACE = [0, 96, 192]
  .flatMap((o) =>
    [0, 6, 10, 14, 18, 22, 26, 30, 34, 38, 41, 44, 47, 50, 53, 56, 60, 66, 72, 78, 84, 90, 96].map((x, i) => {
      const burst = x >= 38 && x <= 60 ? [0, -7, 6, -5, 4, -3, 2, -1][i - 9] ?? 0 : 0;
      const quiet = [0, 0.8, -0.6, 0.7, -0.5][i % 5];
      return `${x + o},${(104 + burst + quiet).toFixed(1)}`;
    }),
  )
  .join(" ");

export function EarthquakeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="earthquake-watch-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6b9d" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ff6b9d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="earthquake-watch-land" gradientUnits="userSpaceOnUse" cx="100" cy="66" r="64">
          <stop offset="0" stopColor="#8a6cff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="earthquake-watch-strip">
          <rect x="0" y="94" width="192" height="18" />
        </clipPath>
      </defs>

      <path d={LAND} fill="url(#earthquake-watch-land)" />
      <path d={COAST} fill="none" stroke="#b9a8ff" strokeOpacity="0.35" strokeWidth="1.2" />
      <path d={FAULT} fill="none" stroke="#b9a8ff" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 3" />

      {RINGS.map(([r, color]) => (
        <circle key={r} cx={EPI.x} cy={EPI.y} r={r} fill={color} fillOpacity="0.05" stroke={color} strokeOpacity="0.5" strokeWidth="1" strokeDasharray="3 2.5" />
      ))}
      <circle cx={EPI.x} cy={EPI.y} r="18" fill="url(#earthquake-watch-glow)" />
      {[0, 2, 4].map((delay) => (
        <circle
          key={delay}
          className="dash-ripple"
          style={{ animationDelay: `${-(delay)}s`, animationDuration: "3.6s" }}
          cx={EPI.x}
          cy={EPI.y}
          r="46"
          fill="none"
          stroke="#ff6b9d"
          strokeWidth="1.2"
        />
      ))}

      {QUAKES.map(([x, y, r, color], i) => (
        <circle key={i} className="dash-blink" style={{ animationDelay: `${-((i * 1300) % 2000)}ms`, animationDuration: "3.6s" }} cx={x} cy={y} r={r} fill={color} />
      ))}
      <circle cx={EPI.x} cy={EPI.y} r="4.5" fill="#ff6b9d" stroke="#0c0b14" strokeWidth="1.2" />

      {[
        [72, 28],
        [130, 74],
      ].map(([x, y]) => (
        <path key={x} d={`M${x} ${y - 3.5} L${x + 3.5} ${y} L${x} ${y + 3.5} L${x - 3.5} ${y} Z`} fill="#3dd68c" stroke="#0c0b14" strokeWidth="0.8" />
      ))}
      <path d="M150 38 L154 45 L146 45 Z" fill="#5fdcc0" stroke="#0c0b14" strokeWidth="0.8" />

      <g clipPath="url(#earthquake-watch-strip)">
        <g className="dash-scroll" style={{ animationDuration: "6s" }}>
          <polyline points={TRACE} fill="none" stroke="#5fdcc0" strokeOpacity="0.75" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
