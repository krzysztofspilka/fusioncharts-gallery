import styles from "./RankRaceArt.module.css";

const BARS = [
  { key: "a", width: 150, color: "#8a6cff" },
  { key: "b", width: 128, color: "#28d9c5" },
  { key: "c", width: 106, color: "#5b8def" },
  { key: "d", width: 86, color: "#f5a623" },
  { key: "e", width: 64, color: "#ff6b9d" },
] as const;

export function RankRaceArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 112" className={className} aria-hidden="true">
      {[52, 88, 124, 160].map((x) => (
        <line key={x} x1={x} x2={x} y1="8" y2="104" stroke="#ffffff" strokeOpacity="0.07" />
      ))}
      {BARS.map((bar, i) => (
        <rect key={bar.key} className={styles[bar.key]} x="16" y={12 + i * 18} width={bar.width} height="13" rx="3" fill={bar.color} />
      ))}
    </svg>
  );
}
