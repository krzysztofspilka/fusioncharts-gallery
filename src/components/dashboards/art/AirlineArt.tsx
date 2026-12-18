import styles from "./AirlineArt.module.css";

const HUB: [number, number] = [38, 46];
const ROUTES = [
  "M38 46 Q 62 8 98 16",
  "M38 46 Q 96 10 150 26",
  "M38 46 Q 112 30 176 50",
  "M38 46 Q 80 64 122 56",
  "M38 46 Q 26 22 12 20",
];
const ENDS: [number, number, string][] = [
  [98, 16, "#b9a8ff"],
  [150, 26, "#b9a8ff"],
  [176, 50, "#f5a623"],
  [122, 56, "#b9a8ff"],
  [12, 20, "#b9a8ff"],
];

/** Bars of the rotation strip, repeated every 96 px so the scroll loops seamlessly: [row, x, width, colour]. */
const BARS: [number, number, number, string][] = [
  [0, 6, 28, "#3dd68c"],
  [0, 42, 24, "#3dd68c"],
  [0, 74, 16, "#3dd68c"],
  [1, 2, 20, "#3dd68c"],
  [1, 30, 32, "#f5a623"],
  [1, 70, 20, "#3dd68c"],
  [2, 12, 28, "#3dd68c"],
  [2, 48, 20, "#ff6b9d"],
  [2, 76, 14, "#3dd68c"],
  [3, 0, 20, "#8a6cff"],
  [3, 26, 28, "#3dd68c"],
  [3, 62, 26, "#3dd68c"],
];

export function AirlineArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="airline-occ-strip">
          <rect x="10" y="64" width="172" height="42" rx="3" />
        </clipPath>
      </defs>

      {ROUTES.map((d, i) => (
        <path key={`r${i}`} d={d} fill="none" stroke="#b9a8ff" strokeOpacity="0.42" strokeWidth="1.2" strokeDasharray="1.5 3" />
      ))}
      {ROUTES.slice(0, 4).map((d, i) => (
        <path
          key={`f${i}`}
          className={styles.flight}
          style={{ animationDelay: `${-i * 0.92}s`, animationDuration: `${3.6 + i * 0.6}s` }}
          d={d}
          pathLength={100}
          fill="none"
          stroke={i === 2 ? "#f5a623" : "#5fdcc0"}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ))}
      {ENDS.map(([x, y, c], i) => (
        <circle key={`e${i}`} className={c === "#f5a623" ? "dash-blink" : undefined} cx={x} cy={y} r={c === "#f5a623" ? 2.6 : 2} fill={c} />
      ))}
      <circle className="dash-ripple" style={{ animationDuration: "2.8s" }} cx={HUB[0]} cy={HUB[1]} r="12" fill="none" stroke="#5fdcc0" strokeOpacity="0.6" />
      <circle cx={HUB[0]} cy={HUB[1]} r="4.2" fill="#5fdcc0" />
      <circle cx={HUB[0]} cy={HUB[1]} r="1.6" fill="#0c0b14" />

      <g clipPath="url(#airline-occ-strip)">
        {[0, 1, 2, 3].map((r) => (
          <line key={`t${r}`} x1="10" x2="182" y1={70 + r * 10} y2={70 + r * 10} stroke="#ffffff" strokeOpacity="0.06" strokeWidth="6" strokeLinecap="round" />
        ))}
        <g className="dash-scroll" style={{ animationDuration: "6.4s" }}>
          {[0, 96, 192].flatMap((off) =>
            BARS.map(([row, x, w, c], i) => <rect key={`${off}-${i}`} x={10 + off + x} y={67 + row * 10} width={w} height="6" rx="2" fill={c} fillOpacity={c === "#8a6cff" ? 0.55 : 0.9} />),
          )}
        </g>
      </g>
      <line className="dash-blink" x1="104" x2="104" y1="62" y2="108" stroke="#8a6cff" strokeWidth="1.4" />
    </svg>
  );
}
