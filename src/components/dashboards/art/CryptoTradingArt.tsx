/** Three coins over a price that climbs and slips, with buys and sells of every size around it. */
const PRICE: [number, number][] = [
  [8, 78], [20, 74], [32, 80], [44, 76], [56, 82], [68, 73], [80, 77], [92, 62], [104, 66], [116, 46], [128, 51], [140, 30], [150, 34], [160, 20], [170, 31], [182, 26],
];
const POINTS = PRICE.map((p) => p.join(",")).join(" ");
const AREA = `M${PRICE.map((p) => p.join(" ")).join(" L")} L182 104 L8 104 Z`;

const TRADES: { x: number; y: number; r: number; buy: boolean }[] = [
  { x: 60, y: 92, r: 4, buy: false },
  { x: 78, y: 62, r: 3, buy: true },
  { x: 100, y: 78, r: 6.5, buy: true },
  { x: 122, y: 66, r: 4, buy: false },
  { x: 134, y: 48, r: 8, buy: true },
  { x: 152, y: 50, r: 3.5, buy: true },
  { x: 168, y: 46, r: 5.5, buy: false },
];

const COINS = [
  { x: 60, y: 30, r: 13, face: "#f0cf3c", rim: "#a87f00" },
  { x: 42, y: 26, r: 15, face: "#8f9dff", rim: "#4f5bd5" },
  { x: 22, y: 30, r: 17, face: "#ff9447", rim: "#c2570c" },
];

export function CryptoTradingArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crypto-trading-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9447" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff9447" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={AREA} fill="url(#crypto-trading-fill)" />
      <line x1="8" x2="184" y1="58" y2="58" stroke="#c58bff" strokeWidth="1.2" strokeDasharray="3 3" />
      {TRADES.map((t, i) => (
        <circle key={t.x} className="dash-pulse" style={{ animationDelay: `${i * -0.4}s`, animationDuration: "2.8s" }} cx={t.x} cy={t.y} r={t.r} fill={t.buy ? "#28d9c5" : "#ff6b9d"} fillOpacity="0.55" stroke={t.buy ? "#28d9c5" : "#ff6b9d"} />
      ))}
      <polyline points={POINTS} fill="none" stroke="#ff9447" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle className="dash-pulse" cx="182" cy="26" r="4.5" fill="#ffffff" stroke="#ff9447" strokeWidth="2" />
      {COINS.map((c, i) => (
        <g key={c.x} className="dash-rise" style={{ animationDelay: `${i * -0.7}s` }}>
          <circle cx={c.x} cy={c.y} r={c.r} fill={c.face} stroke="#0c0b14" strokeWidth="1.5" />
          <circle cx={c.x} cy={c.y} r={c.r - 4} fill="none" stroke={c.rim} strokeWidth="1.6" />
        </g>
      ))}
    </svg>
  );
}
