import styles from "./SkiArt.module.css";

/** Gondola rope from the valley station to the summit, and its cabin spacing. */
const A: [number, number] = [22, 98];
const B: [number, number] = [118, 22];
const CABIN: [number, number] = [19.2, -15.2];
/** Chairlift rope across the lower slope, and its chair spacing. */
const C: [number, number] = [104, 108];
const D: [number, number] = [170, 54];
const CHAIR: [number, number] = [13.2, -10.8];

const along = (start: [number, number], step: [number, number], k: number): [number, number] => [start[0] + step[0] * k, start[1] + step[1] * k];

const RIDGE = "0,66 18,57 34,62 58,41 76,48 100,25 112,31 124,15 140,29 154,23 170,37 192,31";

export function SkiArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="ski-resort-gondola">
          <polygon points={`${A[0]},${A[1] - 3} ${B[0]},${B[1] - 3} ${B[0]},${B[1] + 14} ${A[0]},${A[1] + 14}`} />
        </clipPath>
        <clipPath id="ski-resort-chair">
          <polygon points={`${C[0]},${C[1] - 3} ${D[0]},${D[1] - 3} ${D[0]},${D[1] + 12} ${C[0]},${C[1] + 12}`} />
        </clipPath>
        <linearGradient id="ski-resort-snow" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#b9a8ff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#8a6cff" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* The mountain, a snow cap on each peak and a few runs. */}
      <polygon points={`0,112 ${RIDGE} 192,112`} fill="url(#ski-resort-snow)" />
      <polyline points={RIDGE} fill="none" stroke="#b9a8ff" strokeOpacity="0.55" strokeWidth="1" strokeLinejoin="round" />
      <polygon points="124,15 131,23 127,22 122,24 118,21" fill="#e8ebf2" fillOpacity="0.55" />
      <polygon points="100,25 106,30 102,30 97,28" fill="#e8ebf2" fillOpacity="0.4" />
      <polygon points="58,41 63,45 59,45 54,44" fill="#e8ebf2" fillOpacity="0.35" />
      <path d="M124 26 C110 44 96 52 92 70 S72 96 60 112" fill="none" stroke="#e8ebf2" strokeOpacity="0.1" strokeWidth="3" strokeLinecap="round" />
      <path d="M140 32 C146 52 136 66 146 84 S150 102 142 112" fill="none" stroke="#e8ebf2" strokeOpacity="0.08" strokeWidth="3" strokeLinecap="round" />
      <polygon points="0,112 0,94 30,88 64,98 92,92 128,100 160,94 192,99 192,112" fill="#5fdcc0" fillOpacity="0.07" />

      {/* Föhn wind streaming over the summit ridge. */}
      {[
        [130, 6, 190, -0.4],
        [142, 12, 192, -1.1],
        [150, 19, 192, -0.7],
      ].map(([x1, y, x2, delay]) => (
        <line key={y} x1={x1} x2={x2} y1={y} y2={y} className={styles.gust} style={{ animationDelay: `${delay}s` }} stroke="#f5a623" strokeOpacity="0.85" strokeWidth="1.3" strokeLinecap="round" />
      ))}

      {/* Gondola: rope, towers, stations and cabins climbing to the summit. */}
      <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#b9a8ff" strokeOpacity="0.75" strokeWidth="1.1" />
      {[1.3, 2.6, 3.9].map((k) => {
        const [x, y] = along(A, CABIN, k);
        return <path key={k} d={`M${x} ${y} V${y + 13} M${x - 2.5} ${y + 0.5} H${x + 2.5}`} stroke="#8a6cff" strokeOpacity="0.8" strokeWidth="1.1" fill="none" />;
      })}
      <g clipPath="url(#ski-resort-gondola)">
        <g className={styles.cabins}>
          {[-1, 0, 1, 2, 3, 4].map((k) => {
            const [x, y] = along(A, CABIN, k + 0.5);
            return (
              <g key={k}>
                <line x1={x} x2={x} y1={y} y2={y + 3.5} stroke="#b9a8ff" strokeWidth="0.8" />
                <rect x={x - 3.2} y={y + 3.5} width="6.4" height="6.2" rx="1.4" fill="#b9a8ff" />
                <rect x={x - 2.2} y={y + 4.6} width="4.4" height="2" rx="0.5" fill="#0c0b14" fillOpacity="0.7" />
              </g>
            );
          })}
        </g>
      </g>
      <rect x={A[0] - 8} y={A[1] - 3} width="14" height="9" rx="1.5" fill="#17152a" stroke="#b9a8ff" strokeOpacity="0.85" />
      <rect x={B[0] - 6} y={B[1] - 5} width="14" height="9" rx="1.5" fill="#17152a" stroke="#b9a8ff" strokeOpacity="0.85" />

      {/* The summit station's status light goes from running to wind hold and back. */}
      <circle cx={B[0] + 13} cy={B[1] - 1} r="5.5" fill="none" stroke="#ff6b9d" strokeOpacity="0.7" strokeWidth="1" className="dash-ripple" style={{ animationDuration: "3.2s" }} />
      <circle cx={B[0] + 13} cy={B[1] - 1} r="2.6" fill="#3dd68c" className="dash-alarm" />

      {/* Chairlift: rope, towers and chairs. */}
      <line x1={C[0]} y1={C[1]} x2={D[0]} y2={D[1]} stroke="#5fdcc0" strokeOpacity="0.7" strokeWidth="1" />
      {[1.5, 3.2].map((k) => {
        const [x, y] = along(C, CHAIR, k);
        return <path key={k} d={`M${x} ${y} V${y + 11} M${x - 2} ${y + 0.5} H${x + 2}`} stroke="#5fdcc0" strokeOpacity="0.6" strokeWidth="1" fill="none" />;
      })}
      <g clipPath="url(#ski-resort-chair)">
        <g className={styles.chairs}>
          {[-1, 0, 1, 2, 3, 4].map((k) => {
            const [x, y] = along(C, CHAIR, k + 0.5);
            return <path key={k} d={`M${x} ${y} V${y + 5} H${x - 3.4} M${x - 3.4} ${y + 5} V${y + 2}`} stroke="#5fdcc0" strokeWidth="1.2" fill="none" strokeLinecap="round" />;
          })}
        </g>
      </g>
      <rect x={D[0] - 3} y={D[1] - 4} width="11" height="7" rx="1.2" fill="#17152a" stroke="#5fdcc0" strokeOpacity="0.8" />
    </svg>
  );
}
