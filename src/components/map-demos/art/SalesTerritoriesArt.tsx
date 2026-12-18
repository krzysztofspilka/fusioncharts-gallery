/** A smooth, simplified lower 48. */
const LAND =
  "M14 22C20.3 18.5 36.3 19.3 48 19C59.7 18.7 76 19 84 20C92 21 92 24.7 96 25C100 25.3 103 24 108 22C113 20 121.2 13.5 126 13C130.8 12.5 136.2 15.8 137 19C137.8 22.2 133.2 27.5 131 32C128.8 36.5 126.2 41.3 124 46C121.8 50.7 119 56 118 60C117 64 117.3 66 118 70C118.7 74 122.5 80.7 122 84C121.5 87.3 117.3 91.3 115 90C112.7 88.7 111.2 79.2 108 76C104.8 72.8 100 71.5 96 71C92 70.5 87.3 72.2 84 73C80.7 73.8 78 73.2 76 76C74 78.8 74 88.2 72 90C70 91.8 66.3 89.5 64 87C61.7 84.5 61 77.7 58 75C55 72.3 50.3 71.7 46 71C41.7 70.3 36 71.8 32 71C28 70.2 24.8 68.5 22 66C19.2 63.5 17 60.3 15 56C13 51.7 10.2 45.7 10 40C9.8 34.3 7.7 25.5 14 22Z";

/** Territory borders: west, east, and the line between the plains and the gulf. */
const WEST_EDGE = "C45.7 5 43.3 20.3 44 30C44.7 39.7 49.7 44.3 50 58C50.3 71.7 46.7 103 46 112";
const EAST_EDGE = "C93 5.7 97.8 24 98 34C98.2 44 92.7 47 93 60C93.3 73 98.8 103.3 100 112";
const GULF_EDGE = "C48.7 58.8 56.3 53 62 53C67.7 53 74.3 59.5 80 60C85.7 60.5 93.3 56.7 96 56";

/** The state being clicked, on the border between two territories. */
const STATE = "M98 38C99.3 36.2 102.8 35.7 105 36C107.2 36.3 110.2 38 111 40C111.8 42 111.3 46.2 110 48C108.7 49.8 105.2 51.2 103 51C100.8 50.8 97.8 49.2 97 47C96.2 44.8 96.7 39.8 98 38Z";

/** The house palette at 80% over the tile background, opaque so the regions never show through each other. */
const WEST = "#4b73c3";
const PLAINS = "#c68720";
const GULF = "#4eb29e";
const EAST = "#7159d0";

/** Rep home bases: x, y, colour. */
const REPS: [number, number, string][] = [
  [27, 40, WEST],
  [68, 35, PLAINS],
  [67, 68, GULF],
  [121, 28, EAST],
];

/** Key accounts: x, y, radius. */
const ACCOUNTS: [number, number, number][] = [
  [19, 52, 1.7],
  [36, 28, 1.3],
  [58, 45, 1.4],
  [82, 40, 1.9],
  [80, 66, 1.5],
  [112, 60, 1.4],
  [130, 22, 1.6],
  [118, 81, 1.3],
];

function Rep({ x, y, color, r = 4.2 }: { x: number; y: number; color: string; r?: number }) {
  const k = r / 4.2;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} stroke="#e8ebf2" strokeWidth="0.9" />
      <circle cx={x} cy={y - 1.1 * k} r={1.25 * k} fill="#0c0b14" />
      <path d={`M${x - 2.2 * k} ${y + 2.7 * k}C${x - 1.9 * k} ${y + 1.2 * k} ${x - 1.1 * k} ${y + 0.6 * k} ${x} ${y + 0.6 * k}S${x + 1.9 * k} ${y + 1.2 * k} ${x + 2.2 * k} ${y + 2.7 * k}Z`} fill="#0c0b14" />
    </g>
  );
}

/**
 * A territory map split into four reps' colours. A click hands a border state from the East rep to the
 * picked Plains rep: the state changes colour under the cursor. The still frame shows it handed over.
 */
export function SalesTerritoriesArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <clipPath id="sales-territories-land">
          <path d={LAND} />
        </clipPath>
      </defs>
      <g clipPath="url(#sales-territories-land)">
        <rect x="0" y="0" width="140" height="112" fill={PLAINS} />
        <path d={`M0 60L46 60${GULF_EDGE}L140 56L140 112L0 112Z`} fill={GULF} />
        <path d={`M46 60${GULF_EDGE}`} fill="none" stroke="#0c0b14" strokeWidth="1.1" />
        <path d={`M0 0L46 0${WEST_EDGE}L0 112Z`} fill={WEST} />
        <path d={`M140 0L92 0${EAST_EDGE}L140 112Z`} fill={EAST} />
        <path d={`M46 0${WEST_EDGE}`} fill="none" stroke="#0c0b14" strokeWidth="1.1" />
        <path d={`M92 0${EAST_EDGE}`} fill="none" stroke="#0c0b14" strokeWidth="1.1" />
      </g>
      <path d={STATE} className="dash-heat" style={{ ["--heat-a" as string]: EAST, ["--heat-b" as string]: PLAINS }} fill={PLAINS} stroke="#0c0b14" strokeWidth="1" />

      {ACCOUNTS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#0c0b14" fillOpacity="0.7" stroke="#e8ebf2" strokeOpacity="0.9" strokeWidth="0.55" />
      ))}
      {REPS.map(([x, y, color]) => (
        <Rep key={color} x={x} y={y} color={color} />
      ))}

      <circle className="dash-ripple" style={{ animationDuration: "3.6s" }} cx="104" cy="43.5" r="11" fill="none" stroke="#e8ebf2" strokeOpacity="0.75" strokeWidth="0.9" />
      <path
        className="dash-pulse"
        style={{ animationDuration: "3.6s", animationDelay: "-1.8s" }}
        d="M105 43.5V55.5L108.2 52.6L110.6 57.8L112.6 56.9L110.3 51.8H114.6Z"
        fill="#e8ebf2"
        stroke="#0c0b14"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />

      <rect x="146.5" y="38.5" width="41" height="14" rx="4" fill="#e8ebf2" fillOpacity="0.07" stroke="#e8ebf2" strokeOpacity="0.55" strokeWidth="0.8" />
      {[WEST, PLAINS, GULF, EAST].map((color, i) => {
        const y = 31.5 + i * 14;
        const on = color === PLAINS;
        return (
          <g key={color}>
            <circle cx="153.5" cy={y} r="3.4" fill={color} />
            <rect x="160" y={y - 1.7} width={on ? 22 : 18} height="3.4" rx="1.7" fill="#e8ebf2" fillOpacity={on ? 0.85 : 0.4} />
          </g>
        );
      })}
    </svg>
  );
}
