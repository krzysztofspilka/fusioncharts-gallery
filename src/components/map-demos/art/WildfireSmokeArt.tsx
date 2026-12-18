/**
 * Wildfire incident map, at a glance: the burned area with its uncontrolled edge and completed line,
 * flames at the head, an evacuation zone ahead of it, an air tanker on its run and the wind.
 * Shared `dash-*` classes only; still until the tile is hovered, and finished when still.
 */

const FLAME = "M0 -6.5C1.2 -4 3.6 -2.6 3.6 0.6 3.6 3 2 4.6 0 4.6S-3.6 3 -3.6 0.6C-3.6 -1.2 -2.6 -2.3 -1.8 -3.2 -1.6 -2 -1 -1.2 -0.3 -0.8 -0.6 -3 -0.4 -4.6 0 -6.5Z";

/** Flames along the head of the fire: x, y, size. */
const FLAMES: [number, number, number][] = [
  [104, 38, 1],
  [112, 47, 1.25],
  [113, 59, 1.1],
  [106, 68, 0.9],
];

const PLANE = "M0 -6c.6 0 .9.7.9 1.5v2.6l5.1 2.4v1.2L.9 .5.7 3.6l1.6 1.1v.9L0 5l-2.3.6v-.9l1.6-1.1-.2-3.1-5.1 1.2V.5l5.1-2.4v-2.6C-.9-5.3-.6-6 0-6z";

export function WildfireSmokeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {/* Evacuation zone ahead of the head: its order boundary. */}
      <circle cx="146" cy="70" r="17" fill="#ff6b9d" fillOpacity="0.12" />
      <circle className="dash-flow" cx="146" cy="70" r="17" fill="none" stroke="#ff6b9d" strokeOpacity="0.85" strokeWidth="1.3" />
      <rect x="133" y="88.5" width="26" height="5" rx="2.5" fill="#ff6b9d" fillOpacity="0.85" />

      {/* The burned area grows from the heel towards the head. */}
      <g className="dash-grow" style={{ transformBox: "fill-box", transformOrigin: "left center", animationDelay: "-3.2s" }}>
        <path d="M30 56 C30 40 52 31 76 33 C98 35 116 42 116 54 C116 67 99 74 76 75 C52 76 30 71 30 56 Z" fill="#ff6b9d" fillOpacity="0.16" />
        {/* Uncontrolled edge round the head. */}
        <path d="M58 33.6 C82 31.6 116 40 116 54 C116 68 84 75.6 58 74.6" fill="none" stroke="#ff5d6c" strokeWidth="2.6" strokeLinecap="round" />
        {/* Completed line round the heel. */}
        <path d="M58 33.6 C42 35 30 44 30 56 C30 66 42 73.6 58 74.6" fill="none" stroke="#e8ebf2" strokeWidth="2.6" strokeLinecap="round" />
        {/* Flames ride on the head as it runs. */}
        {FLAMES.map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className="dash-pulse" style={{ animationDelay: `${-i * 0.5}s` }} d={FLAME} fill="#f5a623" stroke="#0c0b14" strokeWidth="1" strokeLinejoin="round" />
          </g>
        ))}
      </g>

      {/* Division tags on the line: A held, D open at the head. */}
      <rect x="18" y="49" width="14" height="12" rx="3" fill="#3dd68c" />
      <path d="M22.6 58L25 51.6L27.4 58M23.4 56H26.6" fill="none" stroke="#0c0b14" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="118" y="30" width="14" height="12" rx="3" fill="#ff5d6c" />
      <path d="M123 33.4V38.6H125.1C126.9 38.6 127.8 37.6 127.8 36S126.9 33.4 125.1 33.4Z" fill="none" stroke="#0c0b14" strokeWidth="1.3" strokeLinejoin="round" />

      {/* An air tanker on its run to the head. */}
      <g className="dash-drift" style={{ animationDelay: "-1.2s" }}>
        <g transform="translate(150 24) rotate(-115) scale(1.25)">
          <path d={PLANE} fill="#5fdcc0" stroke="#0c0b14" strokeWidth="0.8" strokeLinejoin="round" />
        </g>
      </g>

      {/* Wind. */}
      <g fill="none" stroke="#c2c8d6" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 18H32M28 14.5L32 18L28 21.5" />
        <path d="M14 96H32M28 92.5L32 96L28 99.5" />
      </g>
    </svg>
  );
}
