import type { CSSProperties } from "react";
import { US } from "./geo";
import { Art, C, Cells, EdgeFade, INK, UsMap, type Pt } from "./kit";

/** Drought categories D0 to D4, in the tiles' palette: abnormally dry through exceptional. */
const CATEGORY = [
  [C.yellow, 1],
  [C.amber, 1],
  [C.pink, 0.65],
  [C.pink, 1],
  [C.violet, 1],
] as const;

/** A simulated week: a dry West, a flash drought in central Texas, and milder patches elsewhere. */
const CORES: [x: number, y: number, sx: number, sy: number, peak: number][] = [
  [30, 52, 24, 18, 1],
  [75, 80, 9, 7, 0.95],
  [82, 22, 18, 9, 0.5],
  [125, 72, 12, 9, 0.38],
  [14, 10, 12, 8, 0.45],
];
/** Slow ripples that break the cores' edges, as real drought follows rain and terrain rather than circles. */
const ragged = (x: number, y: number) => 1 + 0.12 * Math.sin(x * 0.21 + y * 0.13) + 0.09 * Math.sin(x * 0.07 - y * 0.29 + 1.3) + 0.07 * Math.sin(x * 0.43 + y * 0.37 + 2.1);
const field = (x: number, y: number) => ragged(x, y) * CORES.reduce((m, [cx, cy, sx, sy, peak]) => Math.max(m, peak * Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)), 0);
const category = (v: number) => [0.17, 0.3, 0.46, 0.64, 0.82].filter((t) => v > t).length - 1;

/** A cell for each square of the map in drought, coloured by category. Texas cells flicker as its drought deepens. */
const CELLS = US.mask.flatMap(([row, from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => {
    const x = (from + i) * US.cell;
    const y = row * US.cell;
    const c = category(field(x + US.cell / 2, y + US.cell / 2));
    const texas = Math.hypot((x - 75) / 9, (y - 80) / 7) < 1.2;
    return c < 0 ? [] : [{ x, y, color: CATEGORY[c][0], level: CATEGORY[c][1], delay: texas ? ((from + i + row * 3) % 7) * 0.45 : undefined }];
  }).flat(),
);

/** Major reservoirs and how full they are. */
const RESERVOIRS: [Pt, number][] = [
  [US.at.lakeMead, 0.31],
  [US.at.lakePowell, 0.36],
  [US.at.lakeTravis, 0.38],
  [US.at.lakeTexoma, 0.62],
  [US.at.lakeOroville, 0.7],
  [US.at.elephantButte, 0.14],
];

/** Share of the country in each category, week by week, drawn three periods wide so the scroll loops. */
const share = (x: number, base: number, swing: number, phase: number) => base + swing * Math.sin((2 * Math.PI * x) / 96 + phase) + swing * 0.4 * Math.sin((2 * Math.PI * x) / 32 + phase * 2);
const LAYERS = [
  [9.5, 3, 0, CATEGORY[1]],
  [6.4, 2.4, 0.4, CATEGORY[2]],
  [3.8, 1.6, 0.8, CATEGORY[3]],
  [1.6, 0.9, 1.1, CATEGORY[4]],
] as const;
const AREA = LAYERS.map(([base, swing, phase, [color, level]]) => {
  const top = Array.from({ length: 73 }, (_, i) => `${i * 4},${(107 - share(i * 4, base, swing, phase)).toFixed(1)}`).join(" ");
  return { points: `0,107 ${top} 288,107`, color, level };
});
const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "9s" };

const X = 26;
const Y = 2;
const S = 0.84;
const place = ([px, py]: Pt): Pt => [X + S * px, Y + S * py];

/** Drought Monitor: a week of drought in five categories, reservoirs and the share of the country over time. */
export function DroughtMonitorArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <defs>
        <EdgeFade id="drought-monitor-fade" />
      </defs>
      <UsMap x={X} y={Y} s={S}>
        <Cells cells={CELLS} size={US.cell} gap={0.7} />
        {Object.entries(US.states).map(([code, d]) => (
          <path key={code} d={d} fill="none" stroke={C.lavender} strokeOpacity="0.34" strokeWidth={0.45 / S} strokeLinejoin="round" />
        ))}
      </UsMap>

      {RESERVOIRS.map(([p, full]) => {
        const [x, y] = place(p);
        const ring = 2 * Math.PI * 2.2;
        return (
          <g key={`${p}`}>
            <circle cx={x} cy={y} r="2.2" fill={INK} stroke="#ffffff" strokeOpacity="0.25" strokeWidth="0.9" />
            <circle cx={x} cy={y} r="2.2" fill="none" stroke={C.blue} strokeWidth="0.9" strokeDasharray={`${full * ring} ${ring}`} transform={`rotate(-90 ${x} ${y})`} />
          </g>
        );
      })}

      {/* The key, D0 at the top. */}
      {CATEGORY.map(([color, level], i) => (
        <rect key={i} x="174" y={56 + i * 6} width="5" height="4" rx="0.8" fill={color} fillOpacity={level} />
      ))}

      <g mask="url(#drought-monitor-fade)">
        <g className="dash-scroll" style={SCROLL}>
          {AREA.map(({ points, color, level }) => (
            <polygon key={points.slice(0, 20)} points={points} fill={color} fillOpacity={level * 0.55} />
          ))}
          <polyline points={AREA[0].points.split(" ").slice(1, -1).join(" ")} fill="none" stroke={C.amber} strokeWidth="0.6" />
        </g>
        <line x1="0" x2="192" y1="107.5" y2="107.5" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="0.5" />
      </g>
    </Art>
  );
}
