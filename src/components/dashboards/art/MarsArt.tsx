import styles from "./MarsArt.module.css";

/** Transfer orbit from Earth to Mars, and the stretch the signal travels to the ship two thirds of the way along. */
const ROUTE = "M40 70 Q 90 10 154 40";
const ARC = "M40 70 Q 73.5 29.8 113.3 30";
const STARS: [number, number, number][] = [
  [12, 14, 0.8],
  [44, 9, 0.6],
  [78, 16, 0.9],
  [100, 6, 0.6],
  [176, 14, 0.7],
  [182, 96, 0.8],
  [96, 100, 0.6],
  [70, 58, 0.7],
  [12, 40, 0.6],
  [120, 92, 0.7],
];

export function MarsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="mars-mission-planet" cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor="#ffc07a" />
          <stop offset="0.45" stopColor="#f5a623" />
          <stop offset="0.8" stopColor="#ff6b9d" />
          <stop offset="1" stopColor="#7a3354" />
        </radialGradient>
        <linearGradient id="mars-mission-night" x1="0" x2="1" y1="0" y2="0.35">
          <stop offset="0.5" stopColor="#0c0b14" stopOpacity="0" />
          <stop offset="1" stopColor="#0c0b14" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id="mars-mission-earth" cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#9fc0ff" />
          <stop offset="0.6" stopColor="#5b8def" />
          <stop offset="1" stopColor="#2a4da8" />
        </radialGradient>
      </defs>

      {STARS.map(([x, y, r], i) => (
        <circle key={i} className="dash-blink" style={{ animationDelay: `${-((i * 730) % 2000)}ms` }} cx={x} cy={y} r={r} fill="#b9a8ff" />
      ))}

      <circle className="dash-ripple" style={{ animationDuration: "4s" }} cx="30" cy="80" r="22" fill="none" stroke="#5b8def" strokeOpacity="0.5" />
      <circle cx="30" cy="80" r="13" fill="url(#mars-mission-earth)" />
      <g fill="none" stroke="#5fdcc0" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round">
        <path d="M22 76 q3 -3 7 -1.5 q3 1.5 6 -1" />
        <path d="M25 86 q4 2 8 -0.5" />
      </g>
      <ellipse cx="30" cy="68.6" rx="4" ry="1.1" fill="#ffffff" opacity="0.5" />

      <path d={ROUTE} fill="none" stroke="#b9a8ff" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="1.5 3" />

      <g className="dash-drift" style={{ animationDuration: "5.6s" }}>
        <circle cx="160" cy="44" r="8.6" fill="none" stroke="#ff6b9d" strokeOpacity="0.25" />
        <circle cx="160" cy="44" r="7" fill="url(#mars-mission-planet)" />
        <g fill="#7a3354" opacity="0.4">
          <ellipse cx="157.5" cy="42.5" rx="2" ry="0.8" transform="rotate(-12 157.5 42.5)" />
          <circle cx="162" cy="46.5" r="0.8" />
        </g>
        <ellipse cx="159" cy="37.6" rx="1.8" ry="0.5" fill="#ffffff" opacity="0.6" />
        <circle cx="160" cy="44" r="7" fill="url(#mars-mission-night)" />
      </g>

      <path className={styles.signal} d={ARC} pathLength={100} fill="none" stroke="#5fdcc0" strokeWidth="2.4" strokeLinecap="round" />
      <path className={styles.echo} d={ARC} pathLength={100} fill="none" stroke="#b9a8ff" strokeWidth="1.6" strokeLinecap="round" />

      <circle className="dash-ripple" style={{ animationDuration: "4s", animationDelay: "-0.4s" }} cx="113.3" cy="30" r="7" fill="none" stroke="#5fdcc0" strokeOpacity="0.55" />
      <g transform="translate(113.3 30) rotate(-14)">
        <rect x="-4.5" y="-1.2" width="9" height="2.4" rx="1.2" fill="#e8ebf2" />
        <rect x="-1.2" y="-5.5" width="2.4" height="11" rx="0.6" fill="#b9a8ff" opacity="0.85" />
      </g>

    </svg>
  );
}
