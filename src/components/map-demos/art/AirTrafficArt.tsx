import { EUROPE } from "./geo";
import { Art, C, Cells, Dot, EuropeMap, Mover, Panel, Ripple, arc, fix, type Pt } from "./kit";

const { at } = EUROPE;

/** Busy city pairs, bowed a little like great circles. Routes into Munich are the ones the storm holds. */
const ROUTES: [Pt, Pt, number][] = [
  [at.lhr, at.mad, 6],
  [at.lhr, at.arn, -7],
  [at.cdg, at.fco, 5],
  [at.ams, at.bcn, -6],
  [at.fra, at.ath, 7],
  [at.dub, at.fra, -5],
  [at.lis, at.cdg, 6],
  [at.hel, at.fra, 6],
  [at.lhr, at.waw, -4],
  [at.cph, at.muc, 4],
  [at.mad, at.muc, -6],
];
const PATHS = ROUTES.map(([a, b, lift]) => arc(a, b, lift));
const HELD = new Set([9, 10]);

/** Airports by movements an hour. */
const AIRPORTS: [Pt, number][] = [
  [at.lhr, 2.4], [at.cdg, 2.3], [at.ams, 2.2], [at.fra, 2.1], [at.mad, 2.0], [at.bcn, 1.6], [at.fco, 1.6], [at.ath, 1.4],
  [at.arn, 1.4], [at.cph, 1.5], [at.dub, 1.5], [at.lis, 1.4], [at.hel, 1.3], [at.waw, 1.3], [at.vie, 1.4], [at.zrh, 1.5],
];

/** A thunderstorm line south-west of Munich, as radar cells: a band along 30°, strongest in its core. */
const STORM = (() => {
  const [mx, my] = at.muc;
  const cx = mx - 5;
  const cy = my + 1.5;
  const size = 2.2;
  const cells: { x: number; y: number; color: string; level: number; delay: number }[] = [];
  for (let gx = -8; gx <= 8; gx++) {
    for (let gy = -5; gy <= 5; gy++) {
      const x = cx + gx * size;
      const y = cy + gy * size;
      const u = ((x - cx) * Math.cos(-0.52) - (y - cy) * Math.sin(-0.52)) / 9;
      const v = ((x - cx) * Math.sin(-0.52) + (y - cy) * Math.cos(-0.52)) / 3.4;
      const f = Math.exp(-(u * u) - v * v) * (0.85 + 0.15 * Math.sin(gx * 2.1 + gy * 1.3));
      if (f < 0.16) continue;
      cells.push({ x, y, color: f > 0.62 ? C.pink : f > 0.36 ? C.amber : C.yellow, level: fix(0.25 + 0.6 * f), delay: ((gx * 7 + gy * 13) % 10) * 0.32 });
    }
  }
  return cells;
})();

/** Flights an hour across the network, today and on the same day last year. */
const HOURS = Array.from({ length: 24 }, (_, h) => fix(0.18 + 0.82 * Math.max(0, Math.sin(((h - 4.5) / 19) * Math.PI)) ** 0.6 * (1 + 0.1 * Math.sin(h / 2))));
const chart = (values: number[], dip = 0) =>
  values.map((v, h) => `${(126 + h * 2.4).toFixed(1)},${(46 - v * 26 * (h >= 14 ? 1 - dip : 1)).toFixed(1)}`).join(" ");

/** En-route delay by cause, longest first: weather, then ATC capacity, staffing, airports and the rest. */
const CAUSES: [number, string][] = [
  [48, C.pink],
  [36, C.amber],
  [22, C.violet],
  [14, C.blue],
  [8, C.lavender],
];

/** Air Traffic Flow Monitor: Europe's busiest airspace, flights on their routes and a storm over Munich. */
export function AirTrafficArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <EuropeMap
        id="air-traffic"
        x={2}
        y={4}
        shade={{ de: [C.violet, 0.36], fr: [C.violet, 0.3], gb: [C.violet, 0.3], es: [C.violet, 0.24], it: [C.violet, 0.22], nl: [C.violet, 0.2], ch: [C.violet, 0.16], at: [C.violet, 0.16], be: [C.violet, 0.16] }}
      >
        <Cells cells={STORM} size={2.2} />
        {PATHS.map((d, i) => (
          <path key={d} d={d} fill="none" stroke={HELD.has(i) ? C.pink : C.teal} strokeOpacity={HELD.has(i) ? 0.6 : 0.5} strokeWidth="0.8" />
        ))}
        {PATHS.map((d, i) => (HELD.has(i) ? null : <Mover key={d} d={d} color="#effffb" at={(i * 37) % 90} seconds={3.6 + (i % 4) * 0.7} length={6} size={1.5} />))}

        {/* Aircraft holding over Munich. */}
        <circle cx={at.muc[0]} cy={at.muc[1]} r="5" fill="none" stroke={C.amber} strokeOpacity="0.7" strokeWidth="0.5" strokeDasharray="1.2 1" />
        <Mover d={`M${at.muc[0] - 5} ${at.muc[1]}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0`} color={C.amber} at={20} seconds={3.2} size={1.8} />
        <Mover d={`M${at.muc[0] - 5} ${at.muc[1]}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0`} color={C.amber} at={70} seconds={3.2} size={1.8} />

        {AIRPORTS.map(([p, r]) => (
          <Dot key={`${p}`} at={p} r={r} color={C.teal} />
        ))}
        <Ripple at={at.muc} r={9} color={C.pink} seconds={2.6} />
        <Dot at={at.muc} r={2.1} color={C.pink} />
      </EuropeMap>

      <Panel x={118} y={8} w={70} h={96} />
      <rect x="124" y="13" width="18" height="2" rx="1" fill="#ffffff" fillOpacity="0.3" />
      {[22, 34, 46].map((y) => (
        <line key={y} x1="124" x2="183" y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.06" strokeWidth="0.5" />
      ))}
      <polyline points={chart(HOURS)} fill="none" stroke={C.lavender} strokeOpacity="0.6" strokeWidth="0.7" strokeDasharray="1.4 1.2" strokeLinejoin="round" />
      <polyline className="dash-draw" style={{ animationDuration: "5s" }} points={chart(HOURS.slice(0, 16), 0.2)} fill="none" stroke={C.teal} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle className="dash-blink" cx={126 + 15 * 2.4} cy={fix(46 - HOURS[15] * 26 * 0.8)} r="1.3" fill={C.teal} />

      <rect x="124" y="56" width="22" height="2" rx="1" fill="#ffffff" fillOpacity="0.3" />
      {CAUSES.map(([w, color], i) => (
        <g key={color}>
          <rect x="124" y={63 + i * 7.6} width="56" height="3.6" rx="1.2" fill="#ffffff" fillOpacity="0.05" />
          <rect className={i === 0 ? "dash-grow" : undefined} style={i === 0 ? { animationDuration: "2.8s" } : undefined} x="124" y={63 + i * 7.6} width={w} height="3.6" rx="1.2" fill={color} fillOpacity="0.85" />
        </g>
      ))}
    </Art>
  );
}
