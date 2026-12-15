const BRAND = "#6d4bff";
const ACCENT = "#28d9c5";
const BLUE = "#5b8def";
const GREEN = "#3dd68c";
const CORAL = "#ff7a59";

type Kind =
  | "column"
  | "bar"
  | "line"
  | "area"
  | "grouped"
  | "stacked"
  | "combo"
  | "pie"
  | "donut"
  | "scatter"
  | "bubble"
  | "heat"
  | "sankey"
  | "treemap"
  | "gauge"
  | "map"
  | "candle"
  | "waterfall"
  | "gantt"
  | "funnel"
  | "radar"
  | "box"
  | "scroll"
  | "realtime"
  | "led"
  | "bulb"
  | "cylinder"
  | "radial"
  | "chord"
  | "sunburst"
  | "network"
  | "kagi"
  | "bullet";

const KIND_BY_TYPE: Record<string, Kind> = {
  column2d: "column",
  column3d: "column",
  bar2d: "bar",
  bar3d: "bar",
  line: "line",
  spline: "line",
  area2d: "area",
  splinearea: "area",
  mscolumn2d: "grouped",
  mscolumn3d: "grouped",
  msbar2d: "grouped",
  msbar3d: "grouped",
  overlappedcolumn2d: "grouped",
  overlappedbar2d: "grouped",
  logmscolumn2d: "grouped",
  inversemscolumn2d: "grouped",
  dragcolumn2d: "grouped",
  stackedcolumn2d: "stacked",
  stackedcolumn3d: "stacked",
  stackedbar2d: "stacked",
  stackedbar3d: "stacked",
  msstackedcolumn2d: "stacked",
  msstackedbar2d: "stacked",
  logstackedcolumn2d: "stacked",
  marimekko: "stacked",
  msline: "line",
  msspline: "line",
  msstepline: "line",
  logmsline: "line",
  inversemsline: "line",
  dragline: "line",
  multiaxisline: "line",
  zoomline: "line",
  zoomlinedy: "line",
  timeseries: "line",
  msarea: "area",
  mssplinearea: "area",
  stackedarea2d: "area",
  inversemsarea: "area",
  dragarea: "area",
  pareto2d: "combo",
  pareto3d: "combo",
  pie2d: "pie",
  pie3d: "pie",
  doughnut2d: "donut",
  doughnut3d: "donut",
  multilevelpie: "sunburst",
  sunburst: "sunburst",
  funnel: "funnel",
  pyramid: "funnel",
  scatter: "scatter",
  selectscatter: "scatter",
  zoomscatter: "scatter",
  errorscatter: "scatter",
  bubble: "bubble",
  heatmap: "heat",
  sankey: "sankey",
  chord: "chord",
  treemap: "treemap",
  dragnode: "network",
  radar: "radar",
  boxandwhisker2d: "box",
  errorbar2d: "box",
  errorline: "box",
  angulargauge: "gauge",
  hlineargauge: "bullet",
  hbullet: "bullet",
  vbullet: "bullet",
  thermometer: "cylinder",
  cylinder: "cylinder",
  hled: "led",
  vled: "led",
  bulb: "bulb",
  radialbar: "radial",
  sparkline: "line",
  sparkcolumn: "column",
  sparkwinloss: "column",
  candlestick: "candle",
  kagi: "kagi",
  waterfall2d: "waterfall",
  gantt: "gantt",
};

function kindOf(type: string): Kind {
  if (type.startsWith("maps/")) return "map";
  if (type.startsWith("scroll")) return "scroll";
  if (type.startsWith("realtime")) return "realtime";
  if (KIND_BY_TYPE[type]) return KIND_BY_TYPE[type];
  if (type.includes("line") || type.includes("combi")) return "combo";
  return "column";
}

export function MiniGlyph({ type, className = "h-10 w-16" }: { type: string; className?: string }) {
  const kind = kindOf(type);
  return (
    <svg
      viewBox="0 0 64 40"
      className={className}
      role="img"
      aria-hidden="true"
    >
      {render(kind)}
    </svg>
  );
}

function render(kind: Kind) {
  switch (kind) {
    case "column":
      return (
        <g>
          {[8, 20, 32, 44].map((x, i) => (
            <rect key={x} x={x} y={[20, 8, 24, 14][i]} width="8" height={[16, 28, 12, 22][i]} rx="1.5" fill={BRAND} />
          ))}
        </g>
      );
    case "bar":
      return (
        <g>
          {[6, 16, 26].map((y, i) => (
            <rect key={y} x="6" y={y} width={[40, 28, 50][i]} height="6" rx="1.5" fill={BRAND} />
          ))}
        </g>
      );
    case "line":
      return (
        <g fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6,30 20,18 32,22 46,8 58,14" stroke={BRAND} />
          <polyline points="6,34 20,28 32,30 46,22 58,26" stroke={ACCENT} opacity="0.8" />
        </g>
      );
    case "area":
      return (
        <g>
          <polygon points="6,30 20,18 32,22 46,10 58,16 58,36 6,36" fill={BRAND} opacity="0.25" />
          <polyline points="6,30 20,18 32,22 46,10 58,16" fill="none" stroke={BRAND} strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      );
    case "grouped":
      return (
        <g>
          {[8, 28, 48].map((x) => (
            <g key={x}>
              <rect x={x} y="14" width="6" height="22" rx="1.2" fill={BRAND} />
              <rect x={x + 7} y="20" width="6" height="16" rx="1.2" fill={ACCENT} />
            </g>
          ))}
        </g>
      );
    case "stacked":
      return (
        <g>
          {[10, 28, 46].map((x, i) => (
            <g key={x}>
              <rect x={x} y={[18, 12, 22][i]} width="9" height={[8, 10, 6][i]} rx="1.2" fill={BLUE} />
              <rect x={x} y={[26, 22, 28][i]} width="9" height="10" rx="1.2" fill={BRAND} />
            </g>
          ))}
        </g>
      );
    case "combo":
      return (
        <g>
          {[10, 26, 42].map((x, i) => (
            <rect key={x} x={x} y={[18, 10, 22][i]} width="9" height={[18, 26, 14][i]} rx="1.2" fill={BRAND} opacity="0.85" />
          ))}
          <polyline points="14,16 30,8 46,18 58,12" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "pie":
      return (
        <g>
          <circle cx="32" cy="20" r="15" fill={BRAND} />
          <path d="M32 20 L32 5 A15 15 0 0 1 45 27 Z" fill={ACCENT} />
          <path d="M32 20 L45 27 A15 15 0 0 1 24 33 Z" fill={BLUE} />
        </g>
      );
    case "donut":
      return (
        <g>
          <circle cx="32" cy="20" r="15" fill={BRAND} />
          <path d="M32 20 L32 5 A15 15 0 0 1 46 22 Z" fill={ACCENT} />
          <circle cx="32" cy="20" r="7" fill="var(--surface)" />
        </g>
      );
    case "scatter":
      return (
        <g>
          {[
            [12, 28],
            [20, 20],
            [28, 24],
            [36, 14],
            [44, 18],
            [52, 9],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.6" fill={i % 2 ? ACCENT : BRAND} />
          ))}
        </g>
      );
    case "bubble":
      return (
        <g>
          <circle cx="18" cy="26" r="7" fill={BRAND} opacity="0.7" />
          <circle cx="36" cy="16" r="10" fill={ACCENT} opacity="0.6" />
          <circle cx="50" cy="27" r="5" fill={BLUE} opacity="0.7" />
        </g>
      );
    case "heat":
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={10 + c * 12}
                y={6 + r * 10}
                width="10"
                height="8"
                rx="1.2"
                fill={BRAND}
                opacity={0.25 + ((r + c) % 4) * 0.2}
              />
            )),
          )}
        </g>
      );
    case "sankey":
      return (
        <g>
          <rect x="6" y="8" width="5" height="24" rx="1" fill={BRAND} />
          <rect x="53" y="6" width="5" height="12" rx="1" fill={ACCENT} />
          <rect x="53" y="22" width="5" height="12" rx="1" fill={BLUE} />
          <path d="M11 14 C32 14 32 12 53 12" fill="none" stroke={BRAND} strokeWidth="6" opacity="0.3" />
          <path d="M11 26 C32 26 32 28 53 28" fill="none" stroke={ACCENT} strokeWidth="6" opacity="0.3" />
        </g>
      );
    case "treemap":
      return (
        <g>
          <rect x="6" y="6" width="30" height="28" rx="1.5" fill={BRAND} opacity="0.85" />
          <rect x="38" y="6" width="20" height="16" rx="1.5" fill={ACCENT} opacity="0.8" />
          <rect x="38" y="24" width="20" height="10" rx="1.5" fill={BLUE} opacity="0.8" />
        </g>
      );
    case "gauge":
      return (
        <g fill="none" strokeWidth="5" strokeLinecap="round">
          <path d="M12 32 A20 20 0 0 1 52 32" stroke="var(--border-strong)" />
          <path d="M12 32 A20 20 0 0 1 40 13" stroke={BRAND} />
          <circle cx="32" cy="32" r="2.5" fill={BRAND} stroke="none" />
        </g>
      );
    case "map":
      return (
        <g>
          <g fill="none" stroke={BRAND} strokeWidth="2">
            <circle cx="32" cy="20" r="14" />
            <ellipse cx="32" cy="20" rx="6" ry="14" />
            <line x1="18" y1="20" x2="46" y2="20" />
          </g>
          <circle cx="27" cy="13" r="2" fill={ACCENT} />
          <circle cx="39" cy="26" r="2" fill={ACCENT} />
        </g>
      );
    case "candle":
      return (
        <g strokeWidth="2">
          <line x1="14" y1="8" x2="14" y2="32" stroke={GREEN} />
          <rect x="10" y="14" width="8" height="11" fill={GREEN} />
          <line x1="32" y1="10" x2="32" y2="34" stroke={CORAL} />
          <rect x="28" y="18" width="8" height="12" fill={CORAL} />
          <line x1="50" y1="6" x2="50" y2="28" stroke={GREEN} />
          <rect x="46" y="10" width="8" height="12" fill={GREEN} />
        </g>
      );
    case "waterfall":
      return (
        <g>
          <rect x="6" y="9" width="11" height="7" rx="1" fill={BRAND} />
          <rect x="20" y="16" width="11" height="7" rx="1" fill={BRAND} opacity="0.8" />
          <rect x="34" y="23" width="11" height="7" rx="1" fill={BRAND} opacity="0.7" />
          <rect x="48" y="9" width="11" height="21" rx="1" fill={ACCENT} />
        </g>
      );
    case "gantt":
      return (
        <g>
          <rect x="8" y="8" width="22" height="5" rx="1.5" fill={BRAND} />
          <rect x="20" y="18" width="26" height="5" rx="1.5" fill={ACCENT} />
          <rect x="34" y="28" width="22" height="5" rx="1.5" fill={BLUE} />
        </g>
      );
    case "funnel":
      return (
        <g>
          <polygon points="14,7 50,7 44,15 20,15" fill={BRAND} />
          <polygon points="21,18 43,18 38,26 26,26" fill={ACCENT} />
          <polygon points="27,29 37,29 34,35 30,35" fill={BLUE} />
        </g>
      );
    case "radar":
      return (
        <g fill="none" strokeLinejoin="round">
          <polygon points="32,5 53,16 47,35 17,35 11,16" stroke="var(--border-strong)" strokeWidth="1.5" />
          <polygon points="32,13 45,19 41,31 23,31 19,19" fill={BRAND} fillOpacity="0.25" stroke={BRAND} strokeWidth="2" />
        </g>
      );
    case "scroll":
      return (
        <g>
          {[6, 16, 26, 36, 46].map((x, i) => (
            <rect key={x} x={x} y={[18, 10, 22, 14, 8][i]} width="7" height={[14, 22, 10, 18, 24][i]} rx="1.2" fill={BRAND} />
          ))}
          <rect x="6" y="36" width="52" height="2.5" rx="1.2" fill="var(--border-strong)" />
          <rect x="6" y="36" width="22" height="2.5" rx="1.2" fill={ACCENT} />
        </g>
      );
    case "realtime":
      return (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4,26 14,26 18,12 24,34 28,22 34,26 46,26" stroke={BRAND} strokeWidth="2.5" />
          <circle cx="52" cy="26" r="3.5" fill={ACCENT} stroke="none" />
          <circle cx="52" cy="26" r="7" stroke={ACCENT} strokeWidth="1.5" opacity="0.5" />
        </g>
      );
    case "led":
      return (
        <g>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={6 + i * 5.3} y="14" width="4" height="12" rx="1" fill={i < 4 ? GREEN : i < 7 ? "#f5a623" : "var(--border-strong)"} />
          ))}
        </g>
      );
    case "bulb":
      return (
        <g>
          <circle cx="32" cy="20" r="13" fill={GREEN} opacity="0.25" />
          <circle cx="32" cy="20" r="8" fill={GREEN} />
        </g>
      );
    case "cylinder":
      return (
        <g>
          <rect x="24" y="6" width="16" height="28" rx="8" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
          <rect x="26" y="16" width="12" height="16" rx="6" fill={BLUE} />
        </g>
      );
    case "radial":
      return (
        <g fill="none" strokeLinecap="round" strokeWidth="3.5">
          <path d="M32 6 A14 14 0 1 1 18.5 23.5" stroke={BRAND} />
          <path d="M32 12 A8 8 0 1 1 25 22" stroke={ACCENT} />
        </g>
      );
    case "chord":
      return (
        <g fill="none" strokeWidth="2">
          <circle cx="32" cy="20" r="15" stroke="var(--border-strong)" />
          <path d="M20 11 Q32 20 44 11" stroke={BRAND} strokeWidth="3" opacity="0.7" />
          <path d="M18 26 Q32 20 40 33" stroke={ACCENT} strokeWidth="3" opacity="0.7" />
          <path d="M46 24 Q32 20 26 34" stroke={BLUE} strokeWidth="3" opacity="0.7" />
        </g>
      );
    case "sunburst":
      return (
        <g>
          <circle cx="32" cy="20" r="16" fill={ACCENT} opacity="0.55" />
          <circle cx="32" cy="20" r="11" fill={BLUE} opacity="0.8" />
          <circle cx="32" cy="20" r="6" fill={BRAND} />
          <path d="M32 4 L32 36" stroke="var(--surface)" strokeWidth="1.5" />
          <path d="M16 20 L48 20" stroke="var(--surface)" strokeWidth="1.5" />
        </g>
      );
    case "network":
      return (
        <g>
          <g stroke="var(--border-strong)" strokeWidth="1.5">
            <line x1="12" y1="20" x2="30" y2="10" />
            <line x1="12" y1="20" x2="30" y2="30" />
            <line x1="30" y1="10" x2="50" y2="18" />
            <line x1="30" y1="30" x2="50" y2="18" />
          </g>
          <circle cx="12" cy="20" r="5" fill={BRAND} />
          <circle cx="30" cy="10" r="4" fill={ACCENT} />
          <circle cx="30" cy="30" r="4" fill={BLUE} />
          <circle cx="50" cy="18" r="5.5" fill={BRAND} />
        </g>
      );
    case "kagi":
      return (
        <g fill="none" strokeLinejoin="round">
          <polyline points="6,30 6,22 18,22 18,28 30,28 30,12" stroke={CORAL} strokeWidth="1.5" />
          <polyline points="30,12 42,12 42,18 54,18 54,6" stroke={GREEN} strokeWidth="3" />
        </g>
      );
    case "bullet":
      return (
        <g>
          <rect x="6" y="13" width="52" height="14" rx="2" fill="var(--border-strong)" opacity="0.6" />
          <rect x="6" y="17" width="34" height="6" rx="1.5" fill={BRAND} />
          <rect x="44" y="11" width="2.5" height="18" rx="1" fill={CORAL} />
        </g>
      );
    case "box":
      return (
        <g stroke={BRAND} strokeWidth="2" strokeLinecap="round">
          <line x1="16" y1="8" x2="16" y2="32" />
          <rect x="9" y="14" width="14" height="12" rx="1.5" fill={BRAND} fillOpacity="0.25" />
          <line x1="9" y1="20" x2="23" y2="20" stroke={ACCENT} />
          <line x1="44" y1="6" x2="44" y2="34" />
          <rect x="37" y="12" width="14" height="16" rx="1.5" fill={BRAND} fillOpacity="0.25" />
          <line x1="37" y1="22" x2="51" y2="22" stroke={ACCENT} />
        </g>
      );
  }
}
