import styles from "./PortArt.module.css";

const PALETTE = ["#5fdcc0", "#8a6cff", "#b9a8ff", "#5b8def", "#ff6b9d", "#3dd68c"];

/** Deck stacks on the ship: [column, tiers]. */
const DECK: [number, number][] = [
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 2],
  [4, 3],
  [5, 1],
];

/** Yard stacks on the quay: [column, tiers]. */
const YARD: [number, number][] = [
  [0, 3],
  [1, 4],
  [2, 2],
  [3, 4],
];

export function PortArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="container-terminal-sea">
          <rect x="0" y="86" width="192" height="26" />
        </clipPath>
      </defs>

      {/* Wind streaks. */}
      {[10, 17, 24].map((y, i) => (
        <line key={y} className="dash-flow" style={{ animationDuration: `${1.6 + i * 0.4}s` }} x1={4 + i * 6} x2={44 + i * 4} y1={y} y2={y} stroke="#b9a8ff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      ))}

      {/* Sea. */}
      <rect x="0" y="86" width="192" height="26" fill="#5b8def" fillOpacity="0.1" />
      <g clipPath="url(#container-terminal-sea)">
        {[94, 102].map((y, i) => (
          <path
            key={y}
            className="dash-wave"
            style={{ animationDuration: `${2.6 + i * 0.8}s`, animationDelay: `${-i * 0.9}s` }}
            d={`M-16 ${y} ${Array.from({ length: 14 }, () => "q8 -2.5 16 0").join(" ")}`}
            fill="none"
            stroke="#5b8def"
            strokeOpacity={0.4 - i * 0.12}
            strokeWidth="1.2"
          />
        ))}
      </g>

      {/* Quay and yard. */}
      <rect x="114" y="84" width="78" height="5" fill="#b9a8ff" fillOpacity="0.22" />
      <line x1="114" x2="192" y1="84" y2="84" stroke="#b9a8ff" strokeOpacity="0.6" strokeWidth="1" />
      {YARD.flatMap(([col, tiers]) =>
        Array.from({ length: tiers }, (_, k) => (
          <rect key={`y${col}-${k}`} x={152 + col * 10} y={77 - k * 7} width="9" height="6" rx="0.8" fill={PALETTE[(col * 2 + k) % PALETTE.length]} fillOpacity="0.55" />
        )),
      )}
      <circle className="dash-blink" cx="187" cy="49" r="1.6" fill="#f5a623" />

      {/* Ship alongside. */}
      <g className={styles.bob}>
        <path d="M6 74H114L108 87H14Z" fill="#1b2033" stroke="#5b8def" strokeOpacity="0.8" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="94" y="56" width="11" height="18" rx="1" fill="#262c44" stroke="#5b8def" strokeOpacity="0.6" strokeWidth="0.8" />
        <line x1="96" x2="103" y1="60" y2="60" stroke="#5fdcc0" strokeWidth="1.4" strokeLinecap="round" />
        {DECK.flatMap(([col, tiers]) =>
          Array.from({ length: tiers }, (_, k) => (
            <rect key={`d${col}-${k}`} x={12 + col * 13} y={67 - k * 7} width="12" height="6" rx="0.8" fill={PALETTE[(col + k * 3) % PALETTE.length]} fillOpacity={col === 1 && k === 2 ? 0 : 0.85} />
          )),
        )}
      </g>

      {/* Ship-to-shore crane. */}
      <g stroke="#e8ebf2" strokeOpacity="0.85" strokeLinecap="round" fill="none">
        <line x1="122" y1="84" x2="124" y2="30" strokeWidth="2" />
        <line x1="146" y1="84" x2="144" y2="30" strokeWidth="2" />
        <line x1="123" y1="56" x2="145" y2="56" strokeWidth="1.4" />
        <line x1="134" y1="10" x2="18" y2="27" strokeWidth="0.9" strokeOpacity="0.6" />
        <line x1="134" y1="10" x2="172" y2="27" strokeWidth="0.9" strokeOpacity="0.6" />
        <line x1="134" y1="10" x2="134" y2="27" strokeWidth="1.6" />
      </g>
      <line x1="16" y1="28" x2="174" y2="28" stroke="#e8ebf2" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="146" y="20" width="18" height="7" rx="1" fill="#8a6cff" />
      <circle className="dash-blink" style={{ animationDuration: "1.6s" }} cx="134" cy="9" r="1.7" fill="#ff6b9d" />

      {/* Trolley, cable and the box it carries. */}
      <g className={styles.trolley}>
        <rect x="26" y="25" width="10" height="5" rx="1" fill="#5fdcc0" />
        <line className={styles.cable} x1="31" y1="30" x2="31" y2="39" stroke="#e8ebf2" strokeOpacity="0.8" strokeWidth="0.9" />
        <g className={styles.load}>
          <rect x="24" y="39" width="14" height="2" rx="0.6" fill="#e8ebf2" fillOpacity="0.9" />
          <rect x="25" y="41" width="12" height="6" rx="0.8" fill="#f5a623" />
        </g>
      </g>
    </svg>
  );
}
