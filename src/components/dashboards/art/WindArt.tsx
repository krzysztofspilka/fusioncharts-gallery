import styles from "./WindArt.module.css";

/** Turbines from front to back: hub position, blade length, tower base, the rotor's resting angle and how long a turn takes. */
const TURBINES: { x: number; y: number; blade: number; base: number; angle: number; turn: number; glow: boolean }[] = [
  { x: 168, y: 52, blade: 9, base: 86, angle: 50, turn: 3.6, glow: false },
  { x: 24, y: 50, blade: 11, base: 88, angle: 75, turn: 4.4, glow: false },
  { x: 128, y: 42, blade: 19, base: 94, angle: 20, turn: 3.2, glow: true },
  { x: 70, y: 30, blade: 29, base: 104, angle: 95, turn: 4.8, glow: true },
];

/** One slightly curved blade pointing up from the hub, `l` long. */
const blade = (l: number) => `M0 0 C ${(-l * 0.09).toFixed(1)} ${(-l * 0.3).toFixed(1)} ${(-l * 0.06).toFixed(1)} ${(-l * 0.78).toFixed(1)} 0 ${-l} C ${(l * 0.03).toFixed(1)} ${(-l * 0.72).toFixed(1)} ${(l * 0.07).toFixed(1)} ${(-l * 0.3).toFixed(1)} 0 0Z`;

/** Gentle swell lines, drawn twice as wide as the tile so the drift never shows an end. */
const swell = (y: number, amp: number) => {
  const pts: string[] = [];
  for (let x = -12; x <= 204; x += 6) pts.push(`${x},${(y + amp * Math.sin(x / 9)).toFixed(1)}`);
  return pts.join(" ");
};

export function WindArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="offshore-wind-tower" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e9e4ff" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="offshore-wind-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5b8def" stopOpacity="0.18" />
          <stop offset="1" stopColor="#5b8def" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="offshore-wind-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.14" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.86" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="offshore-wind-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="192" height="112">
          <rect width="192" height="112" fill="url(#offshore-wind-fade)" />
        </mask>
        <radialGradient id="offshore-wind-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#5fdcc0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#5fdcc0" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#offshore-wind-mask)">
        <rect x="0" y="84" width="192" height="28" fill="url(#offshore-wind-sea)" />
        <line x1="0" x2="192" y1="84.5" y2="84.5" stroke="#5b8def" strokeOpacity="0.35" />
      </g>

      {/* Wind coming in from the left. */}
      <g mask="url(#offshore-wind-mask)">
        <path d="M-4 22 C 30 18, 60 26, 96 20 S 160 16, 196 22" fill="none" stroke="#5fdcc0" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" className={styles.streak} />
        <path d="M-4 62 C 26 58, 52 66, 92 60 S 150 56, 196 62" fill="none" stroke="#5fdcc0" strokeOpacity="0.25" strokeWidth="1" strokeLinecap="round" className={styles.streak} style={{ animationDuration: "3.4s", animationDelay: "-1.2s" }} />
      </g>

      {TURBINES.map((t) => (
        <g key={`${t.x}`}>
          <path d={`M${t.x - t.blade * 0.07} ${t.base} L${t.x - t.blade * 0.035} ${t.y + 2} L${t.x + t.blade * 0.035} ${t.y + 2} L${t.x + t.blade * 0.07} ${t.base}Z`} fill="url(#offshore-wind-tower)" />
          <rect x={t.x - t.blade * 0.1} y={t.base - 1.5} width={t.blade * 0.2} height="3" rx="0.8" fill="#f5a623" opacity="0.85" />
          {t.glow && <circle cx={t.x} cy={t.y} r={t.blade * 0.35} fill="url(#offshore-wind-glow)" />}
          <rect x={t.x - t.blade * 0.04} y={t.y - t.blade * 0.07} width={t.blade * 0.2} height={t.blade * 0.12} rx={t.blade * 0.04} fill="#d9d1ff" />
          <g transform={`translate(${t.x} ${t.y}) rotate(${t.angle})`}>
            <g className={styles.rotor} style={{ animationDuration: `${t.turn}s` }}>
              <circle r={t.blade} fill="none" />
              {[0, 120, 240].map((a) => (
                <path key={a} d={blade(t.blade)} transform={`rotate(${a})`} fill="#f1edff" fillOpacity="0.92" />
              ))}
              <circle r={Math.max(1.2, t.blade * 0.07)} fill="#5fdcc0" />
            </g>
          </g>
        </g>
      ))}

      <g mask="url(#offshore-wind-mask)">
        <g className="dash-drift" style={{ animationDuration: "3.2s" }}>
          <polyline points={swell(92, 1.2)} fill="none" stroke="#5b8def" strokeOpacity="0.45" strokeWidth="1" />
          <polyline points={swell(100, 1.4)} fill="none" stroke="#5fdcc0" strokeOpacity="0.3" strokeWidth="1" />
        </g>
        <g className="dash-drift" style={{ animationDuration: "4.4s", animationDelay: "-2s" }}>
          <polyline points={swell(107, 1.6)} fill="none" stroke="#8a6cff" strokeOpacity="0.3" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}
