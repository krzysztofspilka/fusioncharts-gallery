const COLS = 8;
const ROWS = 5;
const PALETTE = ["#5b8def", "#5fdcc0", "#5fdcc0", "#f5a623", "#ff6b9d"];

/** A small bed-census heat map: units down, hours across, filling up towards the right. */
const CELLS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  const heat = Math.min(4, Math.floor(((c * 0.55 + ((r * 7 + c * 3) % 5) * 0.35) / 4.6) * 5));
  return { x: 12 + c * 12, y: 14 + r * 12, color: PALETTE[heat], blink: (i * 37) % 11 === 0 };
});

/** One 96-unit stretch of a calm heart trace, drawn three times so the scroll loops. */
const TRACE = [0, 96, 192]
  .map((o) => `M${o} 100 h18 l3 -3 l3 3 h6 l3 6 l4 -16 l4 14 l3 -4 h12 q4 -4 8 0 h28`)
  .join(" ");

/** The occupancy forecast: census rising past staffed beds, with its band. */
const LINE = "M110 70 C122 66 128 58 138 52 S156 36 166 34 S178 38 182 40";
const BAND = "M110 66 C122 60 128 50 138 43 S156 26 166 23 S178 26 182 27 L182 54 C176 52 172 48 166 46 S150 50 138 61 S120 72 110 74 Z";

export function HospitalArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="hospital-capacity-strip">
          <rect x="0" y="86" width="192" height="26" />
        </clipPath>
        <linearGradient id="hospital-capacity-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0c0b14" stopOpacity="1" />
          <stop offset="0.12" stopColor="#0c0b14" stopOpacity="0" />
          <stop offset="0.88" stopColor="#0c0b14" stopOpacity="0" />
          <stop offset="1" stopColor="#0c0b14" stopOpacity="1" />
        </linearGradient>
      </defs>

      {CELLS.map((cell, i) => (
        <rect
          key={i}
          className={cell.blink ? "dash-blink" : undefined}
          style={cell.blink ? { animationDelay: `${-((i * 900) % 2400)}ms`, animationDuration: "3.2s" } : undefined}
          x={cell.x}
          y={cell.y}
          width="10"
          height="10"
          rx="2"
          fill={cell.color}
          fillOpacity={cell.color === "#5b8def" ? 0.45 : 0.7}
        />
      ))}

      <line x1="108" y1="44" x2="184" y2="44" stroke="#f5a623" strokeOpacity="0.7" strokeWidth="1" strokeDasharray="3 3" />
      <path d={BAND} fill="#8a6cff" fillOpacity="0.2" />
      <path className="dash-draw" style={{ animationDuration: "4.8s" }} d={LINE} fill="none" stroke="#b9a8ff" strokeWidth="1.6" strokeLinecap="round" />
      <circle className="dash-pulse" style={{ animationDuration: "2.4s" }} cx="166" cy="34" r="3" fill="#ff6b9d" />

      <g>
        <rect x="168" y="10" width="14" height="14" rx="3.5" fill="#5fdcc0" fillOpacity="0.16" stroke="#5fdcc0" strokeOpacity="0.55" />
        <path d="M175 13.5v7M171.5 17h7" stroke="#5fdcc0" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      <g clipPath="url(#hospital-capacity-strip)">
        <g className="dash-scroll" style={{ animationDuration: "4.8s" }}>
          <path d={TRACE} fill="none" stroke="#5fdcc0" strokeOpacity="0.8" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
      <rect x="0" y="86" width="192" height="26" fill="url(#hospital-capacity-fade)" />
    </svg>
  );
}
