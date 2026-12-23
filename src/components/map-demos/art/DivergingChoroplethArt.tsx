import { Art, C, UsMap, type StateCode } from "./kit";

/** Population change from 2020 to 2023, in percent, roughly as the US Census Bureau estimates it. */
const CHANGE: Partial<Record<StateCode, number>> = {
  ID: 6.6, FL: 4.7, SC: 4.6, TX: 4.7, UT: 4.7, MT: 3.8, DE: 4.2, AZ: 3.7, NC: 3.7, TN: 3.2, NV: 3, GA: 2.9, SD: 3,
  OK: 2.4, ME: 1.9, NH: 1.7, AL: 1.7, AR: 1.4, CO: 1.6, WA: 1.6, MO: 0.9, IN: 1.1, VA: 0.9, KY: 0.9, WY: 0.9, NE: 0.9,
  ND: 0.7, IA: 0.6, MN: 0.6, KS: 0.6, NM: 0.4, WI: 0.6, OR: 0.2, RI: 0.4, MA: -0.2, NJ: 0.6, CT: 0.6, VT: 0.3,
  MD: 0.2, MS: -0.6, PA: -0.2, MI: -0.1, OH: -0.1, WV: -1.7, LA: -2.2, IL: -1.8, NY: -2.6, CA: -1.4, DC: -2.3,
};

/** States that keep updating while the tile is hovered, as a live choropleth would. */
const LIVE = new Set<StateCode>(["TX", "FL", "NY", "CA", "IL", "ID", "LA", "NC"]);

const SWATCHES = [-3, -2, -1, 0, 1, 2, 3];
const level = (v: number) => (Math.abs(v) < 0.3 ? 0.06 : 0.16 + 0.54 * Math.min(1, Math.abs(v) / 5));
const color = (v: number) => (Math.abs(v) < 0.3 ? C.lavender : v > 0 ? C.teal : C.pink);

/** Diverging Choropleth: states above zero in teal, below in pink, pale near zero, with the two-way key. */
export function DivergingChoroplethArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <UsMap
        x={28}
        y={4}
        s={0.85}
        fill={(state) => {
          const v = CHANGE[state] ?? 0;
          const order = [...LIVE].indexOf(state);
          return { color: color(v), level: level(v), className: order < 0 ? undefined : "dash-flip", style: order < 0 ? undefined : { animationDuration: "3.2s", animationDelay: `${-order * 0.4}s` } };
        }}
      />

      {/* The key: pink below zero, teal above, with zero marked. */}
      {SWATCHES.map((v, i) => (
        <rect key={v} x={64 + i * 9.4} y="99" width="8.8" height="3.4" rx="0.8" fill={color(v * 1.6)} fillOpacity={v === 0 ? 0.12 : level(v * 1.6) + 0.1} />
      ))}
      <line x1={64 + 3 * 9.4 + 4.4} x2={64 + 3 * 9.4 + 4.4} y1="97" y2="104.4" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.6" />
      <g className="dash-drift" style={{ animationDuration: "3.6s" }}>
        <path d={`M${64 + 4 * 9.4 + 4.4} 97.6l-1.3 -2h2.6z`} fill="#ffffff" />
      </g>
    </Art>
  );
}
