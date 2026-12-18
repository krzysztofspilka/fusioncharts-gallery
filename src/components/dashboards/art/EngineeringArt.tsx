import type { CSSProperties } from "react";

/**
 * A commit graph that flows into production. Feature branches leave and rejoin the main line, their
 * commits coloured by author: people, the coding assistant and the coding agent. Daily deploys stand below.
 * The graph repeats every 96 px and is drawn three times, so the scroll loops without a seam.
 */
const TRUNK = 56;
const HUMAN = "#5fdcc0";
const ASSIST = "#8a6cff";
const AGENT = "#ff6b9d";

const BRANCHES = [
  { from: 6, to: 62, y: 32, commits: [[22, HUMAN], [35, ASSIST], [48, AGENT]] as [number, string][] },
  { from: 54, to: 102, y: 80, commits: [[70, AGENT], [84, HUMAN]] as [number, string][] },
];
const MAIN: [number, string, number][] = [
  [6, "#b9a8ff", 2.2],
  [30, HUMAN, 2],
  [62, "#b9a8ff", 2.6],
  [78, ASSIST, 2],
];

function branchPath(from: number, to: number, y: number): string {
  return `M${from} ${TRUNK} C${from + 8} ${TRUNK} ${from + 6} ${y} ${from + 14} ${y} L${to - 14} ${y} C${to - 6} ${y} ${to - 8} ${TRUNK} ${to} ${TRUNK}`;
}

/** Deploys a day, rising to the right. Amber marks a day with a failed deploy. */
const BARS = [3, 4, 3, 5, 4, 6, 5, 6, 7, 6, 8, 7, 9, 8, 10, 9, 11, 12, 11, 13, 12, 14];
const FAILED = new Set([5, 12, 17]);
const BLINK = [8, 14, 20];

const SCROLL: CSSProperties & Record<"--dash-shift", string> = { "--dash-shift": "-96px", animationDuration: "5s" };

export function EngineeringArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="engineering-productivity-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.82" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.92" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="engineering-productivity-mask">
          <rect width="192" height="112" fill="url(#engineering-productivity-fade)" />
        </mask>
        <linearGradient id="engineering-productivity-bar" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5b8def" stopOpacity="0.9" />
          <stop offset="1" stopColor="#5b8def" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      <g mask="url(#engineering-productivity-mask)">
        <g className="dash-scroll" style={SCROLL}>
          {[0, 96, 192].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <line x1="0" y1={TRUNK} x2="96" y2={TRUNK} stroke="#b9a8ff" strokeOpacity="0.55" strokeWidth="1.6" />
              {BRANCHES.map((b) => (
                <path key={b.from} d={branchPath(b.from, b.to, b.y)} fill="none" stroke="#b9a8ff" strokeOpacity="0.32" strokeWidth="1.3" />
              ))}
              {BRANCHES.flatMap((b) =>
                b.commits.map(([x, color]) => <circle key={`${b.from}-${x}`} cx={x} cy={b.y} r="2.6" fill="#0c0b14" stroke={color} strokeWidth="1.6" />),
              )}
              {MAIN.map(([x, color, r]) => (
                <circle key={x} cx={x} cy={TRUNK} r={r} fill={color} />
              ))}
            </g>
          ))}
        </g>
      </g>

      {/* Production: every merge on the main line ships here. */}
      <circle cx="176" cy={TRUNK} r="11" fill="none" stroke={HUMAN} strokeWidth="1.2" className="dash-ripple" style={{ animationDuration: "2.5s" }} />
      <circle cx="176" cy={TRUNK} r="5.5" fill="#0c0b14" stroke={HUMAN} strokeWidth="1.6" />
      <circle cx="176" cy={TRUNK} r="2.2" fill={HUMAN} />

      {BARS.map((h, i) => {
        const x = 14 + i * 7.4;
        const blink = BLINK.indexOf(i);
        return (
          <rect
            key={i}
            x={x}
            y={106 - h}
            width="4.4"
            height={h}
            rx="1"
            fill={FAILED.has(i) ? "#f5a623" : "url(#engineering-productivity-bar)"}
            className={blink >= 0 ? "dash-blink" : undefined}
            style={blink >= 0 ? { animationDuration: "2.6s", animationDelay: `${-blink * 0.8}s` } : undefined}
          />
        );
      })}

      {/* Key dots, top left: people, assistant, agent. */}
      {[HUMAN, ASSIST, AGENT].map((c, i) => (
        <circle key={c} cx={14 + i * 9} cy="14" r="2.6" fill="#0c0b14" stroke={c} strokeWidth="1.6" />
      ))}
      <rect x="44" y="12" width="40" height="4" rx="2" fill="#1d1a2e" />
      <rect x="44" y="12" width="22" height="4" rx="2" fill={ASSIST} className="dash-grow" style={{ animationDuration: "3.2s" }} />
    </svg>
  );
}
