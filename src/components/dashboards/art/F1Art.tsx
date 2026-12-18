import styles from "./F1Art.module.css";

/** The fictional Valcrest circuit, the same outline the dashboard's track map uses. */
const TRACK =
  "M28.4 57.9 C35.0 58.1 50.5 57.9 61.0 57.9 C71.6 57.9 85.3 58.2 91.6 57.9 C97.9 57.6 97.3 57.1 98.8 55.9 C100.3 54.8 101.0 52.7 100.8 51.0 C100.7 49.4 99.6 47.3 97.8 46.1 C95.9 45.0 92.0 45.0 89.6 44.2 C87.2 43.4 84.3 42.7 83.5 41.2 C82.6 39.8 83.1 36.8 84.5 35.4 C85.9 33.9 88.8 33.2 91.6 32.4 C94.5 31.6 99.3 31.8 101.8 30.5 C104.4 29.2 106.4 26.5 106.9 24.6 C107.5 22.6 106.6 19.8 104.9 18.7 C103.2 17.6 101.0 17.4 96.7 17.7 C92.5 18.0 84.5 20.2 79.4 20.7 C74.3 21.1 69.5 21.3 66.1 20.7 C62.7 20.0 59.9 18.4 59.0 16.7 C58.1 15.1 61.7 12.7 61.0 10.9 C60.4 9.1 58.1 6.8 54.9 6.0 C51.7 5.1 46.1 6.0 41.7 6.0 C37.2 6.0 32.0 5.5 28.4 6.0 C24.8 6.5 21.9 7.3 20.2 8.9 C18.5 10.5 17.5 13.8 18.2 15.8 C18.9 17.7 22.3 19.0 24.3 20.7 C26.4 22.3 30.1 23.8 30.4 25.6 C30.8 27.4 28.4 29.8 26.4 31.4 C24.3 33.1 20.2 33.4 18.2 35.4 C16.2 37.3 14.5 40.4 14.1 43.2 C13.8 46.0 15.0 49.7 16.2 52.0 C17.4 54.3 19.2 55.9 21.3 56.9 C23.3 57.9 21.8 57.7 28.4 57.9Z";

/** Cars on track: colour and how far round the lap they are, in seconds of the 12 s loop. */
const CARS: [string, number][] = [
  ["#f5a623", -1.15],
  ["#5fdcc0", -0.85],
  ["#8a6cff", -0.2],
];

/** Tyre stints per row: start and end x, colour, and whether it is still a prediction. */
const SOFT = "#ff6b9d";
const MEDIUM = "#f5a623";
const HARD = "#e8ebf2";
const NOW = 158;
const STINTS: [number, number, string, boolean][][] = [
  [
    [120, NOW, HARD, false],
    [NOW, 184, MEDIUM, true],
  ],
  [
    [120, 146, MEDIUM, false],
    [147, NOW, HARD, false],
    [NOW, 184, HARD, true],
  ],
  [
    [120, 137, SOFT, false],
    [138, NOW, HARD, false],
    [NOW, 184, HARD, true],
  ],
  [
    [120, NOW, HARD, false],
    [NOW, 184, MEDIUM, true],
  ],
  [
    [120, 135, SOFT, false],
    [136, NOW, MEDIUM, false],
    [NOW, 184, SOFT, true],
  ],
];
const STARS = [162, 0, 0, 167, 170];

/** Gap to the leader: the field spreads, bunches behind the safety car, then spreads again. */
const TRACE: [string, string, number][] = [
  ["10,95 40,98 70,101 100,104 112,84 122,80.5 135,83 160,92 184,98", "#b9a8ff", 0.35],
  ["10,90 40,93 70,96 100,99 112,82 122,79 135,81 160,88 184,92", "#b9a8ff", 0.35],
  ["10,84 40,86 70,88 100,90 112,79 122,77.5 135,79 160,82 184,84", "#8a6cff", 1],
  ["10,80 40,81 70,83 90,83 94,95 100,96 112,81 122,76.5 135,77.5 160,79 184,80", "#f5a623", 1],
  ["10,78 40,79 70,80 100,81 112,76 122,75 135,76 160,77 184,78", "#5fdcc0", 1],
];

export function F1Art({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="f1-pit-wall-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0c0b14" stopOpacity="1" />
          <stop offset="0.08" stopColor="#0c0b14" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d={TRACK} fill="none" stroke="#b9a8ff" strokeOpacity="0.14" strokeWidth="5.5" strokeLinejoin="round" />
      <path d={TRACK} fill="none" stroke="#b9a8ff" strokeOpacity="0.45" strokeWidth="0.8" strokeLinejoin="round" />
      <line x1="28.4" y1="55.2" x2="28.4" y2="60.6" stroke="#e8ebf2" strokeOpacity="0.7" strokeWidth="1" />
      {CARS.map(([color, delay]) => (
        <path
          key={color}
          className={styles.car}
          style={{ animationDelay: `${-(delay)}s` }}
          d={TRACK}
          pathLength={100}
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      ))}

      {STINTS.map((row, r) =>
        row.map(([a, b, color, predicted], n) => (
          <rect key={`${r}-${n}`} x={a} y={10 + r * 9} width={b - a} height="4.5" rx="2" fill={color} opacity={predicted ? 0.22 : 0.85} />
        )),
      )}
      {STARS.map((x, r) =>
        x ? <path key={r} d={`M${x} ${10.4 + r * 9} l0.9 1.4 1.6 0.2 -1.2 1.1 0.3 1.6 -1.6 -0.8 -1.6 0.8 0.3 -1.6 -1.2 -1.1 1.6 -0.2Z`} fill="#e8ebf2" /> : null,
      )}
      <line className="dash-blink" style={{ animationDuration: "2.8s" }} x1={NOW} y1="7" x2={NOW} y2="58" stroke="#e8ebf2" strokeOpacity="0.6" strokeWidth="0.7" strokeDasharray="1.5 1.5" />

      <rect className="dash-blink" style={{ animationDuration: "3.6s" }} x="107" y="70" width="31" height="38" rx="2" fill="#f5a623" fillOpacity="0.16" />
      {TRACE.map(([points, color, opacity], n) => (
        <polyline
          key={n}
          className={n === TRACE.length - 1 ? "dash-draw" : undefined}
          style={n === TRACE.length - 1 ? { animationDuration: "4.8s" } : undefined}
          points={points}
          fill="none"
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={n >= 2 ? 1.4 : 1}
          strokeLinejoin="round"
        />
      ))}
      <rect x="0" y="66" width="192" height="46" fill="url(#f1-pit-wall-fade)" />

      <text x="184" y="66" textAnchor="end" fill="#8b93a7" fontSize="7" fontFamily="ui-monospace, monospace">
        Lap 34 of 57
      </text>
    </svg>
  );
}
