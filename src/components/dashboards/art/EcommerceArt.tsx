import type { CSSProperties } from "react";

/**
 * Tile art for E-commerce Live Ops: a dotted world with order pings above a stacked sales
 * stream that jumps when midnight reaches a region, with last year as a dashed line.
 * The stream repeats every 96 units and is drawn three times, so the scroll loops cleanly.
 */

const PERIOD = 96;
const BASE = 104;
const LAYERS = [
  { share: 0.46, color: "#8a6cff", opacity: 0.9 },
  { share: 0.3, color: "#5fdcc0", opacity: 0.85 },
  { share: 0.24, color: "#ff6b9d", opacity: 0.8 },
];

/** Total stream height at x: a calm level, a short wait before midnight, then the launch rush. */
function total(x: number): number {
  const local = x % PERIOD;
  const wait = local > 12 && local < 24 ? -3 * Math.sin(((local - 12) / 12) * Math.PI) : 0;
  const rush = local >= 24 ? 24 * Math.exp(-(local - 24) / 20) : 0;
  return 19 + wait + rush + 0.8 * Math.sin(x * 0.5);
}

const XS = Array.from({ length: (PERIOD * 3) / 2 + 1 }, (_, i) => i * 2);

function band(k: number): string {
  const below = LAYERS.slice(0, k).reduce((a, l) => a + l.share, 0);
  const upTo = below + LAYERS[k].share;
  const top = XS.map((x) => `${x},${(BASE - total(x) * upTo).toFixed(1)}`);
  const bottom = XS.slice()
    .reverse()
    .map((x) => `${x},${(BASE - total(x) * below).toFixed(1)}`);
  return [...top, ...bottom].join(" ");
}

const BANDS = LAYERS.map((_, k) => band(k));
const LAST_YEAR = XS.map((x) => `${x},${(BASE - total(x) * 0.76).toFixed(1)}`).join(" ");

/** A loose dotted world: rows of dots inside three rough continents. */
const LAND: [number, number, number][] = [
  // [centre x, centre y, half width] per row: the Americas, Europe and Africa, Asia and Australia.
  [36, 10, 10], [40, 14, 14], [42, 18, 14], [44, 22, 11], [46, 26, 8], [50, 30, 5],
  [56, 34, 5], [58, 38, 6], [58, 42, 5], [56, 46, 3],
  [98, 10, 6], [100, 14, 8], [98, 18, 6], [102, 22, 9], [104, 26, 10], [106, 30, 9], [106, 34, 7], [106, 38, 6], [104, 42, 4],
  [134, 10, 16], [140, 14, 22], [144, 18, 22], [146, 22, 18], [150, 26, 12], [156, 30, 6], [160, 34, 4],
  [164, 40, 6], [166, 44, 5],
];
const DOTS = LAND.flatMap(([cx, cy, hw]) => {
  const out: [number, number][] = [];
  for (let x = Math.ceil((cx - hw) / 3) * 3; x <= cx + hw; x += 3) out.push([x, cy]);
  return out;
});

const PINGS = [
  { x: 45, y: 22, color: "#5b8def", delay: "-2s" },
  { x: 99, y: 14, color: "#5fdcc0", delay: "0s" },
  { x: 165, y: 42, color: "#5fdcc0", delay: "-1s" },
];

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": `-${PERIOD}px`, animationDuration: "6s" };

export function EcommerceArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ecommerce-ops-edge" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="ecommerce-ops-mask">
          <rect width="192" height="112" fill="url(#ecommerce-ops-edge)" />
        </mask>
      </defs>

      {DOTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill="#b9a8ff" opacity="0.26" />
      ))}
      {PINGS.map((p) => (
        <g key={p.x}>
          <circle className="dash-ripple" style={{ animationDuration: "3s", animationDelay: p.delay }} cx={p.x} cy={p.y} r="9" fill="none" stroke={p.color} strokeWidth="1.2" />
          <circle cx={p.x} cy={p.y} r="2.6" fill={p.color} />
        </g>
      ))}

      <line x1="0" x2="192" y1="64" y2="64" stroke="#3dd68c" strokeOpacity="0.55" strokeDasharray="3 3" />

      <g mask="url(#ecommerce-ops-mask)">
        <g className="dash-scroll" style={SCROLL}>
          {BANDS.map((points, k) => (
            <polygon key={LAYERS[k].color} points={points} fill={LAYERS[k].color} opacity={LAYERS[k].opacity} />
          ))}
          <polyline points={LAST_YEAR} fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1.2" strokeDasharray="3 2.5" />
        </g>
      </g>
    </svg>
  );
}
