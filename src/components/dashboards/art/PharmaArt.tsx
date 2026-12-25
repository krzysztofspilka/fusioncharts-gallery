const METABOLIC = "#f5a623";
const ONCOLOGY = "#8a6cff";
const INFECTIOUS = "#28d9c5";
const CARDIO = "#ff7a59";
const NEURO = "#5b8def";
const IMMUNO = "#ff6b9d";

/** The pipeline: one candidate a row, its phases fading as they get less likely. */
const ROWS = [
  { color: INFECTIOUS, bars: [[10, 62, 0.95]], end: 72 },
  { color: CARDIO, bars: [[10, 34, 0.95], [46, 22, 0.55]], end: null },
  { color: ONCOLOGY, bars: [[10, 24, 0.4]], end: null },
  { color: IMMUNO, bars: [[10, 28, 0.95], [40, 26, 0.6], [68, 16, 0.4]], end: null },
  { color: NEURO, bars: [[22, 20, 0.95], [44, 28, 0.35], [74, 18, 0.2]], end: null },
  { color: METABOLIC, bars: [[30, 26, 0.95], [58, 32, 0.4]], end: null },
] as const;

/** Expected approvals: a column a year, stacked by disease area from the bottom up. */
const COLUMNS = [
  { x: 118, parts: [[INFECTIOUS, 34]] },
  { x: 131, parts: [[ONCOLOGY, 18]] },
  { x: 144, parts: [[CARDIO, 24], [IMMUNO, 22]] },
  { x: 157, parts: [[METABOLIC, 26], [NEURO, 10]] },
  { x: 170, parts: [[METABOLIC, 8], [IMMUNO, 10], [ONCOLOGY, 7]] },
] as const;

export function PharmaArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {ROWS.map((row, r) =>
        row.bars.map(([x, width, opacity], i) => (
          <rect key={`${r}-${i}`} x={x} y={14 + r * 14} width={width} height="9" rx="2.5" fill={row.color} fillOpacity={opacity} />
        )),
      )}
      {/* Results: one approved, one failed, one due. */}
      <path className="dash-pulse" d="M72 12.5 78 18.5 72 24.5 66 18.5Z" fill="#3dd68c" stroke="#0c0b14" strokeWidth="1.5" />
      <path d="m31 43.5 6 6m0-6-6 6" stroke="#ff5d6c" strokeWidth="2" strokeLinecap="round" />
      <path className="dash-blink" d="M44 26.5 50 32.5 44 38.5 38 32.5Z" fill="#0c0b14" stroke="#e8ebf2" strokeWidth="1.5" />
      <line x1="34" y1="8" x2="34" y2="100" stroke="#e8ebf2" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="3 3" />

      <line x1="114" y1="98" x2="184" y2="98" stroke="#e8ebf2" strokeOpacity="0.25" />
      {COLUMNS.map((column, c) => {
        let y = 98;
        return (
          <g key={column.x} className="dash-breathe" style={{ animationDelay: `${-c * 0.6}s` }}>
            {column.parts.map(([color, height]) => {
              y -= height;
              return <rect key={color} x={column.x} y={y} width="9" height={height - 1} rx="1.5" fill={color} fillOpacity="0.92" />;
            })}
          </g>
        );
      })}
    </svg>
  );
}
