/**
 * Tiny, static SVG previews for gallery tiles and related-demo cards.
 * Deliberately *not* live charts — the gallery stays light and fast; the real
 * FusionCharts render lives on the chart page. Glyphs are geometric and use the
 * brand palette. To support a new chart, map its slug to a kind in KIND_BY_SLUG.
 */
import { cn } from "@/lib/cn";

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
  | "box";

// Keyed by FusionCharts alias (stable), not the URL slug.
const KIND_BY_TYPE: Record<string, Kind> = {
  column2d: "column",
  bar2d: "bar",
  line: "line",
  area2d: "area",
  mscolumn2d: "grouped",
  msbar2d: "grouped",
  stackedcolumn2d: "stacked",
  stackedbar2d: "stacked",
  msline: "line",
  mscombi2d: "combo",
  pie2d: "pie",
  doughnut2d: "donut",
  scatter: "scatter",
  bubble: "bubble",
  heatmap: "heat",
  sankey: "sankey",
  treemap: "treemap",
  angulargauge: "gauge",
  "maps/world": "map",
  "maps/usa": "map",
  candlestick: "candle",
  zoomline: "line",
  waterfall2d: "waterfall",
  gantt: "gantt",
  timeseries: "line",
  // newer families
  column3d: "column",
  bar3d: "bar",
  pareto2d: "combo",
  msarea: "area",
  mssplinearea: "area",
  stackedarea2d: "area",
  msspline: "line",
  msstepline: "line",
  spline: "line",
  pie3d: "pie",
  doughnut3d: "donut",
  funnel: "funnel",
  pyramid: "funnel",
  radar: "radar",
  marimekko: "stacked",
  boxandwhisker2d: "box",
  hlineargauge: "gauge",
  thermometer: "gauge",
  // gap-closing additions
  mscombidy2d: "combo",
  msstackedcolumn2d: "stacked",
  logmsline: "line",
  errorbar2d: "box",
  hbullet: "bar",
  zoomscatter: "scatter",
  sparkline: "line",
  sparkcolumn: "column",
  sparkwinloss: "column",
};

export function MiniGlyph({
  type,
  muted = false,
  className = "h-10 w-16",
}: {
  type: string;
  muted?: boolean;
  className?: string;
}) {
  const kind = KIND_BY_TYPE[type] ?? "column";
  return (
    <svg
      viewBox="0 0 64 40"
      className={cn(className, muted && "opacity-40")}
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
