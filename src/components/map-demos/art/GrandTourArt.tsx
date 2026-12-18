// A mountain stage: three departments, the route over two summits to a summit finish,
// and the rider groups riding it. The groups glide along the road on hover.
const ROUTE = "M22 20 C30 34 40 40 40 54 C40 70 52 80 66 72 C78 64 84 50 96 54 C108 58 110 74 124 74 C138 74 140 62 152 66 C162 70 164 82 172 86";

const LAND: [string, string, number][] = [
  ["M0 6 C16 2 34 6 42 22 C50 38 40 60 24 72 C14 80 4 80 0 78 Z", "#5fdcc0", 0.12],
  ["M42 22 C58 6 104 0 136 10 C156 18 162 40 158 58 C154 80 140 98 110 100 C78 102 52 96 34 84 C28 80 26 76 24 72 C40 60 50 38 42 22 Z", "#8a6cff", 0.17],
  ["M136 10 C160 4 186 6 192 8 V100 C178 106 154 104 140 96 C152 84 160 66 158 50 C156 34 150 18 136 10 Z", "#5b8def", 0.08],
];

// Breakaway, peloton and gruppetto: where they sit on the road (per cent of the route) and their size.
const GROUPS: [string, number, number][] = [
  ["#5b8def", 36, 8],
  ["#5fdcc0", 55, 7.5],
  ["#f5a623", 62, 5.5],
];
const LAP = 5;

export function GrandTourArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {LAND.map(([d, c, a], i) => (
        <path key={i} d={d} fill={c} fillOpacity={a} />
      ))}

      {/* The road still to come, dashed, with the raced part drawn over it. */}
      <path d={ROUTE} pathLength={100} fill="none" stroke="#8b93a7" strokeOpacity="0.75" strokeWidth="1.4" strokeDasharray="2.4 2" strokeLinecap="round" />
      <path d={ROUTE} pathLength={100} fill="none" stroke="#b9a8ff" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="58 100" />

      <path d="M91.9 46.5 L96.2 53 L87.6 53 Z" fill="#f4f1ff" />
      <path d="M147.5 58.4 L151.8 64.9 L143.2 64.9 Z" fill="#f4f1ff" />
      <circle cx="172" cy="86" r="3.4" fill="#f4f1ff" stroke="#b9a8ff" strokeWidth="1.6" />
      <circle cx="172" cy="86" r="10" fill="none" stroke="#b9a8ff" strokeOpacity="0.5" className="dash-ripple" />
      <circle cx="22" cy="20" r="2.6" fill="#f4f1ff" />

      {/* Each group is a round dot of dash that travels the route, so it follows every curve. */}
      {GROUPS.map(([color, at, size]) => (
        <path
          key={color}
          d={ROUTE}
          pathLength={100}
          fill="none"
          stroke={color}
          strokeWidth={size}
          strokeLinecap="round"
          className="dash-pass"
          style={{ strokeDasharray: "0.01 99.99", strokeDashoffset: -at, animationDuration: `${LAP}s`, animationDelay: `${(-at / 100) * LAP}s` }}
        />
      ))}

      {/* The gap readout, as a race director sees it. */}
      <g transform="translate(160 22)">
        <rect x="-21" y="-8" width="42" height="16" rx="8" fill="#0c0b14" stroke="#f5a623" strokeOpacity="0.85" strokeWidth="1" />
        <circle cx="-12.5" cy="0" r="3" fill="#f5a623" />
        <text x="4" y="3.2" textAnchor="middle" fontSize="9" fontWeight="600" fill="#f4f1ff" fontFamily="ui-monospace, monospace">
          +1:40
        </text>
      </g>
    </svg>
  );
}
