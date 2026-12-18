/**
 * Tile art for the satellite ground track: a wave-shaped track that ends at the station, the
 * next orbit dashed ahead of it, the circle of ground that can see it, and a city glowing under
 * a visible pass. Still until the tile is hovered; every loop uses the shared dash-* classes.
 */

type Pt = readonly [number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A smooth line through the points (Catmull-Rom written as cubic Béziers). */
function smooth(pts: readonly Pt[]): string {
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

/** The ground track: a sine-like wave, as a station at 51.6° draws on a flat world map. */
const wave = (from: number, to: number, shift = 0) => {
  const pts: Pt[] = [];
  for (let x = from; x <= to + 0.01; x += 6) pts.push([x, 58 - 32 * Math.sin((2 * Math.PI * (x - 8 - shift)) / 132)]);
  return smooth(pts);
};

const SAT: Pt = [134, 58 - 32 * Math.sin((2 * Math.PI * (134 - 8)) / 132)];
const PAST = wave(-6, SAT[0]);
const NEXT = wave(SAT[0], 198);
/** The orbit before last, east of this one because the Earth turns underneath. */
const EARLIER = wave(-6, 198, 24);

const LAND = [
  smooth([[18, 30], [34, 22], [52, 24], [58, 34], [48, 44], [40, 54], [32, 48], [22, 40], [18, 30]]),
  smooth([[44, 62], [56, 64], [60, 76], [54, 92], [48, 98], [44, 84], [44, 62]]),
  smooth([[86, 28], [112, 20], [150, 18], [176, 26], [170, 40], [150, 46], [128, 44], [108, 52], [94, 46], [86, 28]]),
  smooth([[96, 56], [110, 54], [116, 66], [108, 84], [100, 80], [96, 56]]),
  smooth([[150, 76], [166, 74], [174, 84], [164, 92], [152, 88], [150, 76]]),
];

const CITY: Pt = [148, 52];
const CITIES: Pt[] = [
  [36, 34],
  [52, 82],
  [104, 62],
  [122, 32],
  [164, 30],
];

/** The station from above: a truss with four solar wings and a column of modules. */
function Station({ at }: { at: Pt }) {
  const [x, y] = at;
  const wings = [-9, -5.2, 2.2, 6];
  return (
    <g fill="#ffffff">
      <rect x={x - 9.5} y={y - 0.6} width="19" height="1.2" rx="0.4" />
      {wings.map((dx) => (
        <g key={dx}>
          <rect x={x + dx} y={y - 5} width="3" height="3.6" rx="0.4" />
          <rect x={x + dx} y={y + 1.4} width="3" height="3.6" rx="0.4" />
        </g>
      ))}
      <rect x={x - 1.1} y={y - 3.2} width="2.2" height="6.4" rx="0.6" />
    </g>
  );
}

export function SpaceStationArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {LAND.map((d) => (
        <path key={d} d={d} fill="#8a6cff" fillOpacity="0.14" stroke="#b9a8ff" strokeOpacity="0.2" strokeWidth="0.6" />
      ))}

      <path d={EARLIER} fill="none" stroke="#5fdcc0" strokeOpacity="0.18" strokeWidth="1" strokeLinecap="round" />
      <path d={PAST} fill="none" stroke="#5fdcc0" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
      {/* A bright stretch runs along the track into the station: still, it rests just behind it. */}
      <path
        d={PAST}
        pathLength={100}
        fill="none"
        stroke="#c9fff1"
        strokeWidth="2"
        strokeLinecap="round"
        className="dash-pass"
        style={{ strokeDasharray: "16 84", strokeDashoffset: -84, animationDuration: "3.6s", animationDelay: "-3.02s" }}
      />
      <path d={NEXT} fill="none" stroke="#b9a8ff" strokeOpacity="0.85" strokeWidth="1.2" strokeLinecap="round" className="dash-flow" style={{ animationDuration: "1.6s" }} />

      {CITIES.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#7d8497" />
      ))}

      {/* The ground that can see the station, and a ring that keeps spreading from it. */}
      <circle cx={SAT[0]} cy={SAT[1]} r="21" fill="#5fdcc0" fillOpacity="0.1" stroke="#5fdcc0" strokeOpacity="0.55" strokeWidth="0.8" />
      <circle cx={SAT[0]} cy={SAT[1]} r="21" fill="none" stroke="#5fdcc0" strokeWidth="1" opacity="0" className="dash-ripple" style={{ animationDuration: "2.4s" }} />

      {/* A city under a visible pass glows. */}
      <circle cx={CITY[0]} cy={CITY[1]} r="5" fill="#ffd166" fillOpacity="0.3" className="dash-blink" style={{ animationDuration: "2s" }} />
      <circle cx={CITY[0]} cy={CITY[1]} r="2.2" fill="#ffd166" stroke="#0c0b14" strokeWidth="0.6" />

      <circle cx={SAT[0]} cy={SAT[1]} r="7.5" fill="#5fdcc0" fillOpacity="0.28" />
      <Station at={SAT} />
    </svg>
  );
}
