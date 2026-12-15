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

export function LabArt({ slug, className = "h-28 w-48" }: { slug: string; className?: string }) {
  switch (slug) {
    case "trading-desk":
      return (
        <svg viewBox="0 0 192 112" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden="true">
          {[14, 30, 46, 62, 78, 94, 110, 126, 142, 158, 174].map((x, i) => {
            const up = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1][i];
            const top = [58, 52, 60, 48, 42, 50, 38, 34, 40, 28, 22][i];
            const h = [16, 12, 14, 18, 10, 16, 14, 12, 18, 14, 16][i];
            const color = up ? "#3dd68c" : "#ff6b9d";
            return (
              <g key={x} className="lab-rise" style={{ animationDelay: `${i * 60}ms` }}>
                <line x1={x} x2={x} y1={top - 6} y2={top + h + 6} stroke={color} strokeWidth="1.5" />
                <rect x={x - 4} y={top} width="8" height={h} rx="1" fill={color} />
              </g>
            );
          })}
          <polyline className="lab-draw" points="8,74 30,68 52,70 74,60 96,56 118,50 140,46 162,38 186,30" fill="none" stroke="#b9a8ff" strokeWidth="2" />
          {[10, 22, 34, 46, 58, 70, 82, 94, 106, 118, 130, 142, 154, 166, 178].map((x, i) => {
            const h = [8, 5, 10, 6, 12, 7, 9, 14, 6, 8, 11, 9, 13, 7, 10][i];
            return <rect key={x} x={x} y={104 - h} width="7" height={h} fill="#5b8def" opacity="0.6" />;
          })}
        </svg>
      );
    case "retirement-odds":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <path className="lab-breathe" d="M10 92 C60 80 120 40 182 8 L182 92 C120 90 60 92 10 92 Z" fill="#6d4bff" opacity="0.25" />
          <path className="lab-breathe" style={{ animationDelay: "300ms" }} d="M10 92 C60 84 120 58 182 34 L182 80 C120 82 60 88 10 92 Z" fill="#6d4bff" opacity="0.45" />
          <path className="lab-draw" d="M10 92 C60 86 120 68 182 54" fill="none" stroke="#5fdcc0" strokeWidth="2.5" />
          <line x1="10" x2="182" y1="46" y2="46" stroke="#f5a623" strokeDasharray="4 4" strokeWidth="1.5" />
          <circle className="lab-pulse" cx="182" cy="54" r="4" fill="#5fdcc0" />
        </svg>
      );
    case "ops-center":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="lab-ops-edge" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="0.14" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="0.86" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <mask id="lab-ops-mask">
              <rect width="192" height="112" fill="url(#lab-ops-edge)" />
            </mask>
            <linearGradient id="lab-ops-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0.4" stopColor="#5fdcc0" stopOpacity="0.3" />
              <stop offset="1" stopColor="#5fdcc0" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[46, 62, 78, 94].map((y) => (
            <line key={y} x1="0" x2="192" y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.06" />
          ))}
          <g mask="url(#lab-ops-mask)">
            <g className="lab-ops-slow">
              <polyline points={OPS_LATENCY} fill="none" stroke="#8a6cff" strokeOpacity="0.6" strokeWidth="1.5" strokeLinejoin="round" />
            </g>
            <g className="lab-ops-fast">
              <path d={OPS_AREA} fill="url(#lab-ops-fill)" />
              <polyline points={OPS_TRACE} fill="none" stroke="#5fdcc0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          </g>
          {[48, 80, 112, 144].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy="22" r="9" fill={i === 2 ? "#f5a623" : "#3dd68c"} opacity="0.14" />
              <circle className={i === 2 ? "lab-ops-soft" : undefined} cx={x} cy="22" r="5" fill={i === 2 ? "#f5a623" : "#3dd68c"} />
            </g>
          ))}
        </svg>
      );
    case "election-night":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <defs>
            <clipPath id="lab-usa">
              <polygon points="14.8,11.6 16.5,18.3 16.3,28.1 15.7,36.0 17.7,40.5 21.1,44.2 22.8,47.5 26.4,53.6 32.7,55.4 36.3,60.0 43.1,59.4 53.3,63.6 61.5,63.6 66.3,62.1 70.8,65.8 75.4,70.6 77.9,68.2 80.7,68.2 86.1,75.2 92.0,80.0 92.3,74.9 94.3,71.8 99.4,69.7 102.2,68.5 109.6,70.0 114.7,70.6 114.1,67.0 118.6,66.4 122.9,66.4 127.1,68.8 129.9,67.6 132.8,70.3 133.6,74.6 136.2,79.4 138.7,82.5 141.0,80.4 141.2,77.6 139.5,72.4 137.6,67.3 137.3,64.2 138.7,61.5 143.5,57.9 147.2,55.4 154.0,51.8 152.6,46.6 155.4,41.7 158.2,38.1 158.2,35.4 163.9,33.8 166.7,32.6 169.5,31.7 167.5,29.3 169.0,25.9 172.3,24.4 178.0,22.6 175.7,15.6 171.8,14.7 169.5,16.8 165.3,22.0 155.7,22.0 151.4,24.4 144.1,27.2 141.8,30.5 132.5,31.4 134.2,28.1 131.3,19.2 128.8,17.4 114.1,12.9 98.3,9.8 18.8,9.8 20.2,10.1" />
            </clipPath>
          </defs>
          <g clipPath="url(#lab-usa)">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} className="lab-flip" style={{ animationDelay: `${(i * 233) % 2400}ms` }} x={14 + i * 14} y="0" width="14" height="112" fill={i % 3 === 1 ? "#28d9c5" : i % 4 === 0 ? "#2a2f3c" : "#8a6cff"} opacity="0.85" />
            ))}
          </g>
          <polygon points="14.8,11.6 16.5,18.3 16.3,28.1 15.7,36.0 17.7,40.5 21.1,44.2 22.8,47.5 26.4,53.6 32.7,55.4 36.3,60.0 43.1,59.4 53.3,63.6 61.5,63.6 66.3,62.1 70.8,65.8 75.4,70.6 77.9,68.2 80.7,68.2 86.1,75.2 92.0,80.0 92.3,74.9 94.3,71.8 99.4,69.7 102.2,68.5 109.6,70.0 114.7,70.6 114.1,67.0 118.6,66.4 122.9,66.4 127.1,68.8 129.9,67.6 132.8,70.3 133.6,74.6 136.2,79.4 138.7,82.5 141.0,80.4 141.2,77.6 139.5,72.4 137.6,67.3 137.3,64.2 138.7,61.5 143.5,57.9 147.2,55.4 154.0,51.8 152.6,46.6 155.4,41.7 158.2,38.1 158.2,35.4 163.9,33.8 166.7,32.6 169.5,31.7 167.5,29.3 169.0,25.9 172.3,24.4 178.0,22.6 175.7,15.6 171.8,14.7 169.5,16.8 165.3,22.0 155.7,22.0 151.4,24.4 144.1,27.2 141.8,30.5 132.5,31.4 134.2,28.1 131.3,19.2 128.8,17.4 114.1,12.9 98.3,9.8 18.8,9.8 20.2,10.1" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="30" y="100" width="132" height="5" rx="2.5" fill="#2a2f3c" />
          <rect className="lab-grow" x="30" y="100" width="74" height="5" rx="2.5" fill="#8a6cff" />
          <rect className="lab-grow" style={{ animationDelay: "400ms" }} x="104" y="100" width="40" height="5" fill="#28d9c5" />
          <line x1="96" x2="96" y1="97" y2="108" stroke="#ffffff" strokeOpacity="0.7" />
        </svg>
      );
    case "match-day":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g fill="none" stroke="#3dd68c" strokeOpacity="0.55" strokeWidth="1.5">
            <rect x="10" y="10" width="172" height="92" rx="2" />
            <line x1="96" x2="96" y1="10" y2="102" />
            <circle cx="96" cy="56" r="14" />
            <rect x="10" y="32" width="26" height="48" />
            <rect x="156" y="32" width="26" height="48" />
          </g>
          {[
            [150, 44, 6],
            [162, 60, 9],
            [140, 70, 4],
            [44, 50, 7],
            [30, 64, 5],
            [168, 52, 11],
          ].map(([x, y, r], i) => (
            <circle key={i} className="lab-pulse" style={{ animationDelay: `${i * 300}ms` }} cx={x} cy={y} r={r} fill={i < 3 || i === 5 ? "#8a6cff" : "#f5a623"} opacity="0.85" />
          ))}
        </svg>
      );
    case "rank-race":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              className="lab-race"
              style={{ animationDelay: `${i * 220}ms` }}
              x="16"
              y={12 + i * 18}
              width={[150, 128, 104, 86, 62][i]}
              height="13"
              rx="3"
              fill={["#8a6cff", "#28d9c5", "#5b8def", "#f5a623", "#ff6b9d"][i]}
            />
          ))}
          <text x="176" y="104" textAnchor="end" fill="#fff" opacity="0.35" fontSize="22" fontWeight="700">
            2026
          </text>
        </svg>
      );
    case "chart-art":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g className="lab-spin" style={{ transformOrigin: "96px 56px", animationDuration: "40s" }}>
            <path d={rose(96, 56, 46, 5)} fill="none" stroke="#8a6cff" strokeWidth="1.4" />
            <path d={rose(96, 56, 34, 7)} fill="none" stroke="#28d9c5" strokeWidth="1.2" />
            <path d={rose(96, 56, 22, 4)} fill="none" stroke="#f5a623" strokeWidth="1.2" />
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
            <line key={x} className="lab-rod" x1={x} x2={x} y1="34" y2="70" stroke="#8b93a7" strokeWidth="1.2" />
          ))}
          <path className="lab-flow" d="M48 36 H74 M85 16 V8 H128 V22" fill="none" stroke="#5fdcc0" strokeWidth="1.4" />
          <g fill="none" strokeWidth="1">
            <path d="M106 102 H182" stroke="#8b93a7" strokeOpacity="0.4" />
            <polyline className="lab-draw" points="106,96 120,94 134,95 148,92 162,93 176,90 182,90" stroke="#5fdcc0" />
          </g>
          <text x="18" y="104" fill="#8b93a7" fontSize="7" fontFamily="ui-monospace, monospace">PWR 98.6%</text>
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
          <g className="lab-flow" fill="none" strokeWidth="10" strokeOpacity="0.35">
            <path d="M20 31 C55 31 56 47 91 47" stroke="#8a6cff" />
            <path d="M20 61 C55 61 56 83 91 83" stroke="#28d9c5" />
            <path d="M20 91 C55 91 56 52 91 52" stroke="#5b8def" />
            <path d="M101 47 C136 47 137 56 172 56" stroke="#f5a623" />
            <path d="M101 83 C136 83 137 66 172 66" stroke="#ff6b9d" />
          </g>
        </svg>
      );
    case "offshore-platform":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g fill="none" stroke="#8b93a7" strokeWidth="1.2" strokeLinejoin="round">
            <path d="M34 26 H96 V34 H34 Z M40 34 L32 96 M90 34 L98 96 M37 56 H93 M35 76 H95 M37 56 L95 76 M93 56 L35 76" />
            <path d="M48 26 V12 M48 12 L58 26 M78 26 L100 6" />
            <path d="M20 46 H112" strokeDasharray="3 3" strokeOpacity="0.6" />
            <path d="M14 96 H118" />
            <path d="M58 96 V106 M72 96 V108 M86 96 V104" strokeOpacity="0.6" />
          </g>
          <circle className="lab-pulse" cx="100" cy="6" r="2" fill="#f5a623" />
          <path className="lab-flow" d="M98 92 H124 C132 92 132 70 140 70 H182" fill="none" stroke="#5fdcc0" strokeWidth="1.4" />
          <g fill="none" strokeWidth="1">
            <path d="M136 50 H182" stroke="#8b93a7" strokeOpacity="0.4" />
            <polyline className="lab-draw" points="136,40 146,38 156,41 166,36 176,37 182,34" stroke="#5fdcc0" />
            <path d="M136 30 H182" stroke="#f5a623" strokeOpacity="0.6" strokeDasharray="2 3" />
          </g>
          <text x="136" y="22" fill="#8b93a7" fontSize="7" fontFamily="ui-monospace, monospace">BOPD vs target</text>
        </svg>
      );
    case "hedge-fund":
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <path d="M8 96 L8 82 L40 84 L72 92 L104 88 L136 84 L168 86 L184 84 L184 96 Z" fill="#ff6b9d" opacity="0.35" />
          <polyline points="8,60 30,54 52,58 74,44 96,48 118,34 140,38 162,24 184,18" fill="none" stroke="#8a6cff" strokeWidth="1.5" strokeDasharray="4 3" />
          <polyline className="lab-draw" points="8,62 30,50 52,52 74,36 96,40 118,24 140,30 162,14 184,10" fill="none" stroke="#5fdcc0" strokeWidth="2.5" />
          <circle className="lab-pulse" cx="184" cy="10" r="4" fill="#5fdcc0" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
          <g className="lab-spin" style={{ transformOrigin: "96px 56px" }}>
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
