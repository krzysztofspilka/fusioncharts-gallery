import type { CSSProperties } from "react";

/** Busbars of a small transmission network, on the 192 by 112 tile. */
const NODES: Record<string, [number, number]> = {
  a: [40, 16],
  b: [98, 12],
  c: [150, 22],
  d: [22, 44],
  e: [76, 40],
  f: [130, 50],
  g: [52, 70],
  h: [108, 72],
  i: [164, 66],
};

/** Links drawn from sender to receiver, so the moving dashes show the direction of flow. */
const LINKS: [string, string, string][] = [
  ["b", "a", "#5fdcc0"],
  ["b", "e", "#8a6cff"],
  ["c", "b", "#5fdcc0"],
  ["a", "d", "#8a6cff"],
  ["a", "e", "#5b8def"],
  ["c", "f", "#8a6cff"],
  ["d", "g", "#5b8def"],
  ["e", "g", "#8a6cff"],
  ["f", "h", "#5b8def"],
  ["g", "h", "#8a6cff"],
  ["i", "f", "#5fdcc0"],
  ["h", "i", "#5b8def"],
];

/** One 96-unit stretch of a frequency trace with a dip and its recovery, drawn three times so the scroll loops. */
const TRACE = [0, 96, 192]
  .flatMap((o) =>
    Array.from({ length: 25 }, (_, k) => {
      const x = k * 4;
      const dip = x >= 36 && x <= 80 ? -8 * Math.exp(-((x - 46) ** 2) / 30) - 3 * Math.exp(-((x - 58) ** 2) / 120) : 0;
      const wiggle = 0.7 * Math.sin(x * 0.55) + 0.4 * Math.sin(x * 1.3 + 1);
      return `${x + o},${(100 + wiggle - dip).toFixed(1)}`;
    }),
  )
  .join(" ");

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "6s" };

export function GridArt({ className }: { className?: string }) {
  const [ex, ey] = NODES.e;
  const [fx, fy] = NODES.f;
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="grid-control-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.88" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="grid-control-mask">
          <rect width="192" height="112" fill="url(#grid-control-fade)" />
        </mask>
        <radialGradient id="grid-control-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6b9d" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ff6b9d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {LINKS.map(([from, to]) => {
        const [x1, y1] = NODES[from];
        const [x2, y2] = NODES[to];
        return <line key={`${from}${to}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b9a8ff" strokeOpacity="0.16" strokeWidth="2.4" />;
      })}
      {LINKS.map(([from, to, color], k) => {
        const [x1, y1] = NODES[from];
        const [x2, y2] = NODES[to];
        return (
          <line
            key={`f${from}${to}`}
            className="dash-flow"
            style={{ animationDuration: `${2.8 + (k % 3) * 0.4}s` }}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeOpacity="0.75"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        );
      })}

      {/* The overloaded circuit: the one link the control room is watching. */}
      <ellipse cx={(ex + fx) / 2} cy={(ey + fy) / 2} rx="30" ry="14" fill="url(#grid-control-glow)" className="dash-blink" style={{ animationDuration: "2.4s" }} />
      <line x1={ex} y1={ey} x2={fx} y2={fy} stroke="#ff6b9d" strokeWidth="2.2" strokeLinecap="round" className="dash-blink" style={{ animationDuration: "2.4s" }} />
      <line x1={ex} y1={ey} x2={fx} y2={fy} className="dash-flow" stroke="#ffd1e0" strokeOpacity="0.9" strokeWidth="1" strokeLinecap="round" style={{ animationDuration: "2s" }} />

      {/* An interconnector landing from the right. */}
      <line x1="192" y1="36" x2={NODES.c[0]} y2={NODES.c[1]} stroke="#5fdcc0" strokeOpacity="0.14" strokeWidth="2.4" />
      <line x1="192" y1="36" x2={NODES.c[0]} y2={NODES.c[1]} className="dash-flow" stroke="#5fdcc0" strokeOpacity="0.75" strokeWidth="1.3" style={{ animationDuration: "3.2s" }} />

      {Object.entries(NODES).map(([id, [x, y]]) => (
        <rect key={id} x={x - 9} y={y - 2.6} width="18" height="5.2" rx="1.4" fill="#17152a" stroke="#b9a8ff" strokeOpacity="0.85" strokeWidth="0.9" />
      ))}

      <line x1="0" x2="192" y1="94.5" y2="94.5" stroke="#f5a623" strokeOpacity="0.35" strokeDasharray="3 3" />
      <line x1="0" x2="192" y1="105.5" y2="105.5" stroke="#f5a623" strokeOpacity="0.35" strokeDasharray="3 3" />
      <g mask="url(#grid-control-mask)">
        <g className="dash-scroll" style={SCROLL}>
          <polyline points={TRACE} fill="none" stroke="#b9a8ff" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
