import { AirlineArt } from "./art/AirlineArt";
import { CryptoTradingArt } from "./art/CryptoTradingArt";
import { EarthquakeArt } from "./art/EarthquakeArt";
import { EcommerceArt } from "./art/EcommerceArt";
import { EngineeringArt } from "./art/EngineeringArt";
import { F1Art } from "./art/F1Art";
import { EvArt } from "./art/EvArt";
import { FabArt } from "./art/FabArt";
import { GpuArt } from "./art/GpuArt";
import { GridArt } from "./art/GridArt";
import { HospitalArt } from "./art/HospitalArt";
import { MarsArt } from "./art/MarsArt";
import { MetroArt } from "./art/MetroArt";
import { MineArt } from "./art/MineArt";
import { PaymentsArt } from "./art/PaymentsArt";
import { PharmaArt } from "./art/PharmaArt";
import { PortArt } from "./art/PortArt";
import { RankRaceArt } from "./art/RankRaceArt";
import { SkiArt } from "./art/SkiArt";
import { SocArt } from "./art/SocArt";
import { TaxiArt } from "./art/TaxiArt";
import { WindArt } from "./art/WindArt";
import { SocialMonitoringArt } from "./art/SocialMonitoringArt";

const OPS_BEAT: [number, number][] = [
  [0, 76], [16, 76], [22, 73], [28, 76], [36, 76], [40, 50], [44, 94], [48, 64], [52, 76], [64, 76], [72, 70], [80, 76], [96, 76],
];
const OPS_TRACE = [0, 96, 192].flatMap((offset) => OPS_BEAT.map(([x, y]) => `${x + offset},${y}`)).join(" ");
const OPS_AREA = `M${OPS_TRACE.split(" ").join(" L")} L288,112 L0,112 Z`;
const OPS_LATENCY = Array.from({ length: 65 }, (_, i) => {
  const x = i * 4;
  const y = 54 + 6 * Math.sin((2 * Math.PI * x) / 64) + 2 * Math.sin((2 * Math.PI * x) / 32);
  return `${x},${y.toFixed(1)}`;
}).join(" ");

/** Match Day: where the passing team stands, the chain the ball follows, and the rivals pressing. */
const MATCH_TEAM: [number, number][] = [
  [28, 56], [56, 30], [58, 80], [86, 46], [108, 72], [126, 36], [146, 58], [160, 82],
];
const MATCH_PASSES = [0, 1, 3, 2, 4, 3, 5, 6, 4, 7, 6].map((i) => MATCH_TEAM[i].join(",")).join(" ");
const MATCH_RIVALS: [number, number][] = [
  [72, 60], [98, 30], [118, 54], [138, 76], [150, 40], [170, 60],
];


/** Hedge Fund: daily profit and loss bars under the NAV line. */
const HEDGE_PNL = [6, -4, 9, 3, -7, 12, 5, -3, 8, 14, -6, 4, 10, -2, 7, 11, -5, 9, 13, 6];

/** Revenue Drill-down: funnel stages from all revenue down to one product line. */
const FUNNEL = [
  { top: 172, bottom: 140, color: "#8a6cff" },
  { top: 136, bottom: 108, color: "#5b8def" },
  { top: 104, bottom: 80, color: "#28d9c5" },
  { top: 76, bottom: 56, color: "#3dd68c" },
  { top: 52, bottom: 36, color: "#f5a623" },
];

export function DashboardArt({ slug, className = "h-28 w-48" }: { slug: string; className?: string }) {
  switch (slug) {
    case "earthquake-watch":
      return <EarthquakeArt className={className} />;
    case "social-monitoring":
      return <SocialMonitoringArt className={className} />;
    case "mars-mission":
      return <MarsArt className={className} />;
    case "payments-fraud":
      return <PaymentsArt className={className} />;
    case "gpu-cluster":
      return <GpuArt className={className} />;
    case "security-ops":
      return <SocArt className={className} />;
    case "f1-pit-wall":
      return <F1Art className={className} />;
    case "airline-occ":
      return <AirlineArt className={className} />;
    case "grid-control":
      return <GridArt className={className} />;
    case "hospital-capacity":
      return <HospitalArt className={className} />;
    case "ecommerce-ops":
      return <EcommerceArt className={className} />;
    case "taxi-fleet":
      return <TaxiArt className={className} />;
    case "engineering-productivity":
      return <EngineeringArt className={className} />;
    case "ski-resort":
      return <SkiArt className={className} />;
    case "container-terminal":
      return <PortArt className={className} />;
    case "metro-control":
      return <MetroArt className={className} />;
    case "autonomous-mine":
      return <MineArt className={className} />;
    case "semiconductor-fab":
      return <FabArt className={className} />;
    case "pharma-pipeline":
      return <PharmaArt className={className} />;
    case "crypto-trading":
      return <CryptoTradingArt className={className} />;
    case "ev-factory":
      return <EvArt className={className} />;
    case "trading-desk":
      // A terminal in miniature: a ticker tape, candles, an order ladder, a sector map, a yield curve and alerts.
      return (
        <svg viewBox="0 0 192 112" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden="true">
          <defs>
            <clipPath id="trading-desk-tape">
              <rect x="4" y="4" width="184" height="10" rx="3" />
            </clipPath>
          </defs>
          {[
            [4, 18, 116, 58],
            [124, 18, 64, 58],
            [4, 80, 62, 28],
            [70, 80, 56, 28],
            [130, 80, 58, 28],
          ].map(([x, y, w, h]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="4" fill="#ffffff" fillOpacity="0.035" stroke="#ffffff" strokeOpacity="0.08" />
          ))}

          <rect x="4" y="4" width="184" height="10" rx="3" fill="#ffffff" fillOpacity="0.035" />
          <g clipPath="url(#trading-desk-tape)">
            <g className="dash-scroll" style={{ ["--dash-shift" as string]: "-96px", animationDuration: "4.8s" }}>
              {[0, 96, 192].flatMap((offset) =>
                [0, 32, 64].map((x, i) => (
                  <g key={offset + x}>
                    <rect x={offset + x + 8} y="7.5" width="10" height="3" rx="1.5" fill="#b9a8ff" opacity="0.7" />
                    <rect x={offset + x + 20} y="7.5" width="8" height="3" rx="1.5" fill={i === 1 ? "#ff6b9d" : "#3dd68c"} />
                  </g>
                )),
              )}
            </g>
          </g>

          {[14, 23, 32, 41, 50, 59, 68, 77, 86, 95, 104].map((x, i) => {
            const up = [1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1][i];
            const top = [52, 47, 44, 46, 40, 34, 37, 42, 41, 47, 53][i];
            const h = [8, 7, 6, 9, 8, 7, 8, 6, 9, 8, 6][i];
            const color = up ? "#3dd68c" : "#ff6b9d";
            return (
              <g key={x} className="dash-rise" style={{ animationDelay: `${-(i * 260)}ms` }}>
                <line x1={x} x2={x} y1={top - 3} y2={top + h + 3} stroke={color} strokeWidth="1" />
                <rect x={x - 2.5} y={top} width="5" height={h} rx="1" fill={color} />
              </g>
            );
          })}
          <polyline className="dash-draw" points="10,58 28,51 46,47 64,41 82,44 100,52 114,56" fill="none" stroke="#f5a623" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
          {[12, 20, 28, 36, 44, 52, 60, 68, 76, 84, 92, 100, 108].map((x, i) => {
            const h = [3, 4, 2, 5, 3, 4, 6, 5, 9, 11, 8, 6, 4][i];
            return <rect key={x} x={x} y={72 - h} width="5" height={h} rx="0.5" fill="#5b8def" opacity="0.55" />;
          })}

          {[30, 22, 38, 16].map((w, i) => (
            <rect key={`ask-${w}`} className="dash-grow" style={{ animationDelay: `${-(i * 700)}ms` }} x="130" y={24 + i * 6} width={w} height="4" rx="1" fill="#ff6b9d" opacity="0.7" />
          ))}
          <rect x="130" y="47.5" width="52" height="5" rx="1.5" fill="#ffffff" fillOpacity="0.08" />
          <rect x="132" y="49" width="16" height="2" rx="1" fill="#3dd68c" />
          {[18, 34, 26, 44].map((w, i) => (
            <rect key={`bid-${w}`} className="dash-grow" style={{ animationDelay: `${-(i * 900 + 400)}ms` }} x="130" y={56 + i * 6} width={w} height="4" rx="1" fill="#3dd68c" opacity="0.7" />
          ))}

          {[
            [8, 84, 26, 20, "#3dd68c", "#ff6b9d"],
            [36, 84, 14, 11, "#5fdcc0", "#5fdcc0"],
            [52, 84, 10, 11, "#ff6b9d", "#ff6b9d"],
            [36, 97, 26, 7, "#ff6b9d", "#3dd68c"],
          ].map(([x, y, w, h, a, b], i) => (
            <rect
              key={`tile-${i}`}
              className={a !== b ? "dash-heat" : undefined}
              style={a !== b ? { ["--heat-a" as string]: a, ["--heat-b" as string]: b, animationDelay: `${-i * 900}ms` } : undefined}
              x={x}
              y={y}
              width={w}
              height={h}
              rx="1.5"
              fill={a as string}
              opacity="0.75"
            />
          ))}

          <polyline points="74,90 82,94 90,99 98,100 106,98 114,93 122,87" fill="none" stroke="#6a7186" strokeWidth="1" strokeDasharray="2 2" />
          <polyline className="dash-rise" points="74,86 82,89 90,94 98,96 106,95 114,91 122,86" fill="none" stroke="#b9a8ff" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />

          {[0, 1, 2].map((i) => (
            <g key={`alert-${i}`}>
              <circle className={i === 0 ? "dash-blink" : undefined} cx="137" cy={87 + i * 7} r="2" fill={["#ff6b9d", "#f5a623", "#3dd68c"][i]} />
              <rect x="142" y={86 + i * 7} width={[38, 30, 34][i]} height="2.5" rx="1.25" fill="#ffffff" fillOpacity="0.25" />
            </g>
          ))}
        </svg>
      );
    case "retirement-odds":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <path className="dash-breathe" d="M10 92 C60 80 120 40 182 8 L182 92 C120 90 60 92 10 92 Z" fill="#6d4bff" opacity="0.25" />
          <path className="dash-breathe" style={{ animationDelay: "-120ms" }} d="M10 92 C60 84 120 58 182 34 L182 80 C120 82 60 88 10 92 Z" fill="#6d4bff" opacity="0.45" />
          <path className="dash-draw" d="M10 92 C60 86 120 68 182 54" fill="none" stroke="#5fdcc0" strokeWidth="2.5" />
          <line x1="10" x2="182" y1="46" y2="46" stroke="#f5a623" strokeDasharray="4 4" strokeWidth="1.5" />
          <circle className="dash-pulse" cx="182" cy="54" r="4" fill="#5fdcc0" />
        </svg>
      );
    case "ops-center":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dash-ops-edge" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="0.14" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="0.86" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <mask id="dash-ops-mask">
              <rect width="192" height="112" fill="url(#dash-ops-edge)" />
            </mask>
            <linearGradient id="dash-ops-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0.4" stopColor="#5fdcc0" stopOpacity="0.3" />
              <stop offset="1" stopColor="#5fdcc0" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[46, 62, 78, 94].map((y) => (
            <line key={y} x1="0" x2="192" y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.06" />
          ))}
          <g mask="url(#dash-ops-mask)">
            <g className="dash-ops-slow">
              <polyline points={OPS_LATENCY} fill="none" stroke="#8a6cff" strokeOpacity="0.6" strokeWidth="1.5" strokeLinejoin="round" />
            </g>
            <g className="dash-ops-fast">
              <path d={OPS_AREA} fill="url(#dash-ops-fill)" />
              <polyline points={OPS_TRACE} fill="none" stroke="#5fdcc0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          </g>
          {[48, 80, 112, 144].map((x, i) => (
            <g key={x}>
              <circle className={i === 3 ? "dash-alarm" : undefined} cx={x} cy="22" r="9" fill={i === 2 ? "#f5a623" : "#3dd68c"} opacity="0.14" />
              <circle className={i === 2 ? "dash-ops-soft" : i === 3 ? "dash-alarm" : undefined} cx={x} cy="22" r="5" fill={i === 2 ? "#f5a623" : "#3dd68c"} />
            </g>
          ))}
        </svg>
      );
    case "election-night":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <defs>
            <clipPath id="dash-usa">
              <polygon points="14.8,11.6 16.5,18.3 16.3,28.1 15.7,36.0 17.7,40.5 21.1,44.2 22.8,47.5 26.4,53.6 32.7,55.4 36.3,60.0 43.1,59.4 53.3,63.6 61.5,63.6 66.3,62.1 70.8,65.8 75.4,70.6 77.9,68.2 80.7,68.2 86.1,75.2 92.0,80.0 92.3,74.9 94.3,71.8 99.4,69.7 102.2,68.5 109.6,70.0 114.7,70.6 114.1,67.0 118.6,66.4 122.9,66.4 127.1,68.8 129.9,67.6 132.8,70.3 133.6,74.6 136.2,79.4 138.7,82.5 141.0,80.4 141.2,77.6 139.5,72.4 137.6,67.3 137.3,64.2 138.7,61.5 143.5,57.9 147.2,55.4 154.0,51.8 152.6,46.6 155.4,41.7 158.2,38.1 158.2,35.4 163.9,33.8 166.7,32.6 169.5,31.7 167.5,29.3 169.0,25.9 172.3,24.4 178.0,22.6 175.7,15.6 171.8,14.7 169.5,16.8 165.3,22.0 155.7,22.0 151.4,24.4 144.1,27.2 141.8,30.5 132.5,31.4 134.2,28.1 131.3,19.2 128.8,17.4 114.1,12.9 98.3,9.8 18.8,9.8 20.2,10.1" />
            </clipPath>
          </defs>
          <g clipPath="url(#dash-usa)">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} className="dash-flip" style={{ animationDelay: `${-((i * 233) % 960)}ms` }} x={14 + i * 14} y="0" width="14" height="112" fill={i % 3 === 1 ? "#ff5a5f" : i % 4 === 0 ? "#2a2f3c" : "#4c8dff"} opacity="0.85" />
            ))}
          </g>
          <polygon points="14.8,11.6 16.5,18.3 16.3,28.1 15.7,36.0 17.7,40.5 21.1,44.2 22.8,47.5 26.4,53.6 32.7,55.4 36.3,60.0 43.1,59.4 53.3,63.6 61.5,63.6 66.3,62.1 70.8,65.8 75.4,70.6 77.9,68.2 80.7,68.2 86.1,75.2 92.0,80.0 92.3,74.9 94.3,71.8 99.4,69.7 102.2,68.5 109.6,70.0 114.7,70.6 114.1,67.0 118.6,66.4 122.9,66.4 127.1,68.8 129.9,67.6 132.8,70.3 133.6,74.6 136.2,79.4 138.7,82.5 141.0,80.4 141.2,77.6 139.5,72.4 137.6,67.3 137.3,64.2 138.7,61.5 143.5,57.9 147.2,55.4 154.0,51.8 152.6,46.6 155.4,41.7 158.2,38.1 158.2,35.4 163.9,33.8 166.7,32.6 169.5,31.7 167.5,29.3 169.0,25.9 172.3,24.4 178.0,22.6 175.7,15.6 171.8,14.7 169.5,16.8 165.3,22.0 155.7,22.0 151.4,24.4 144.1,27.2 141.8,30.5 132.5,31.4 134.2,28.1 131.3,19.2 128.8,17.4 114.1,12.9 98.3,9.8 18.8,9.8 20.2,10.1" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="30" y="100" width="132" height="5" rx="2.5" fill="#2a2f3c" />
          <rect className="dash-grow" x="30" y="100" width="74" height="5" rx="2.5" fill="#4c8dff" />
          <rect className="dash-grow" style={{ animationDelay: "-160ms" }} x="104" y="100" width="40" height="5" fill="#ff5a5f" />
          <line x1="96" x2="96" y1="97" y2="108" stroke="#ffffff" strokeOpacity="0.7" />
        </svg>
      );
    case "match-day":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g fill="none" stroke="#3dd68c" strokeOpacity="0.45" strokeWidth="1.2">
            <rect x="10" y="10" width="172" height="92" rx="2" />
            <line x1="96" x2="96" y1="10" y2="102" />
            <circle cx="96" cy="56" r="14" />
            <rect x="10" y="32" width="26" height="48" />
            <rect x="156" y="32" width="26" height="48" />
          </g>
          <polyline points={MATCH_PASSES} fill="none" stroke="#b9a8ff" strokeOpacity="0.28" strokeWidth="1" strokeLinejoin="round" />
          <polyline className="dash-pass" points={MATCH_PASSES} pathLength={100} fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {MATCH_TEAM.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill="#8a6cff" />
          ))}
          {MATCH_RIVALS.map(([x, y], i) => (
            <circle key={i} className="dash-drift" style={{ animationDelay: `${i * -0.52}s` }} cx={x} cy={y} r="3.4" fill="#f5a623" opacity="0.85" />
          ))}
        </svg>
      );
    case "rank-race":
      return <RankRaceArt className={className} />;
    case "chart-art":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g className="dash-burst" style={{ transformOrigin: "96px 56px" }}>
            <g className="dash-spin" style={{ transformOrigin: "96px 56px", animationDuration: "12s" }}>
              <path d={rose(96, 56, 46, 5)} fill="none" stroke="#8a6cff" strokeWidth="1.4" />
            </g>
            <g className="dash-spin" style={{ transformOrigin: "96px 56px", animationDuration: "7.2s", animationDirection: "reverse" }}>
              <path d={rose(96, 56, 34, 7)} fill="none" stroke="#28d9c5" strokeWidth="1.2" />
            </g>
            <g className="dash-spin" style={{ transformOrigin: "96px 56px", animationDuration: "4.4s" }}>
              <path d={rose(96, 56, 22, 4)} fill="none" stroke="#f5a623" strokeWidth="1.2" />
            </g>
          </g>
        </svg>
      );
    case "nuclear-plant":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g fill="none" stroke="#8b93a7" strokeWidth="1.2" strokeLinejoin="round">
            <rect x="18" y="24" width="30" height="62" rx="15" />
            <rect x="74" y="16" width="22" height="54" rx="11" />
            <circle cx="62" cy="82" r="6" />
            <path d="M48 36 H74 M85 70 V82 H68 M56 82 H48 M85 16 V8 H128 V22" />
            <path d="M120 22 H150 L144 44 H126 Z" />
            <circle cx="166" cy="33" r="9" />
            <path d="M150 33 H157 M135 44 V54 H96 V60" />
          </g>
          {[24, 30, 36, 42].map((x) => (
            <line key={x} className="dash-rod" x1={x} x2={x} y1="34" y2="70" stroke="#8b93a7" strokeWidth="1.2" />
          ))}
          <path className="dash-flow" d="M48 36 H74 M85 16 V8 H128 V22" fill="none" stroke="#5fdcc0" strokeWidth="1.4" />
        </svg>
      );
    case "warehouse-flow":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          {[20, 50, 80].map((y, i) => (
            <rect key={y} x="10" y={y} width="10" height="22" rx="2" fill={["#8a6cff", "#28d9c5", "#5b8def"][i]} />
          ))}
          {[34, 70].map((y, i) => (
            <rect key={y} x="91" y={y} width="10" height="26" rx="2" fill={["#f5a623", "#ff6b9d"][i]} />
          ))}
          <rect x="172" y="42" width="10" height="36" rx="2" fill="#3dd68c" />
          <g className="dash-flow" fill="none" strokeWidth="10" strokeOpacity="0.35">
            <path d="M20 31 C55 31 56 47 91 47" stroke="#8a6cff" />
            <path d="M20 61 C55 61 56 83 91 83" stroke="#28d9c5" />
            <path d="M20 91 C55 91 56 52 91 52" stroke="#5b8def" />
            <path d="M101 47 C136 47 137 56 172 56" stroke="#f5a623" />
            <path d="M101 83 C136 83 137 66 172 66" stroke="#ff6b9d" />
          </g>
        </svg>
      );
    case "offshore-wind":
      return <WindArt className={className} />;
    case "hedge-fund":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <line x1="8" x2="184" y1="86" y2="86" stroke="#ffffff" strokeOpacity="0.12" />
          {HEDGE_PNL.map((v, i) => (
            <rect
              key={i}
              className="dash-rise"
              style={{ animationDelay: `${i * -0.14}s`, animationDuration: "2s" }}
              x={10 + i * 8.6}
              y={v > 0 ? 86 - v : 86}
              width="5"
              height={Math.abs(v)}
              rx="1"
              fill={v > 0 ? "#3dd68c" : "#ff6b9d"}
              opacity="0.7"
            />
          ))}
          <polyline points="8,58 30,52 52,56 74,44 96,48 118,36 140,40 162,28 184,24" fill="none" stroke="#8a6cff" strokeWidth="1.5" strokeDasharray="4 3" />
          <polyline className="dash-draw" points="8,60 30,48 52,50 74,34 96,38 118,22 140,28 162,12 184,8" fill="none" stroke="#5fdcc0" strokeWidth="2.5" />
          <g className="dash-scroll" style={{ ["--dash-shift" as string]: "168px", animationDuration: "4.8s" }}>
            <line x1="12" x2="12" y1="6" y2="100" stroke="#ffffff" strokeOpacity="0.35" strokeDasharray="2 3" />
          </g>
          <circle className="dash-pulse" cx="184" cy="8" r="4" fill="#5fdcc0" />
        </svg>
      );
    case "revenue-drilldown":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          {FUNNEL.map((stage, i) => (
            <path
              key={i}
              className="dash-flip"
              style={{ animationDelay: `${-(i * 0.24)}s`, animationDuration: "2.4s" }}
              d={`M${96 - stage.top / 2} ${10 + i * 19} H${96 + stage.top / 2} L${96 + stage.bottom / 2} ${26 + i * 19} H${96 - stage.bottom / 2} Z`}
              fill={stage.color}
              opacity="0.9"
            />
          ))}
          <path className="dash-flow" d="M96 6 V106" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" fill="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g className="dash-spin" style={{ transformOrigin: "96px 56px" }}>
            <circle cx="96" cy="56" r="14" fill="#6d4bff" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={arc(96, 56, 18, 32, i * 90 + 4, i * 90 + 86)} fill={["#8a6cff", "#28d9c5", "#5b8def", "#f5a623"][i]} opacity="0.9" />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d={arc(96, 56, 36, 48, i * 36 + 3, i * 36 + 33)} fill={["#8a6cff", "#28d9c5", "#5b8def", "#f5a623"][i % 4]} opacity="0.55" />
            ))}
          </g>
        </svg>
      );
  }
}

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const p = (r: number, a: number) => {
    const t = ((a - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`;
  };
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

function rose(cx: number, cy: number, r: number, k: number): string {
  const pts: string[] = [];
  for (let i = 0; i <= 720; i += 1) {
    const t = (i / 720) * Math.PI * 2;
    const rr = r * Math.cos(k * t);
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}
