import { ImageResponse } from "next/og";

export const alt = "FusionCharts demos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BARS = [
  { h: 150, c: "#6d4bff" },
  { h: 230, c: "#8a6cff" },
  { h: 190, c: "#28d9c5" },
  { h: 300, c: "#5b8def" },
  { h: 260, c: "#ff6b9d" },
  { h: 340, c: "#f5a623" },
];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 72,
          background: "linear-gradient(135deg, #0b0c10 0%, #1a1440 55%, #2d1f7a 100%)",
          color: "#e8ebf2",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>FusionCharts</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>Explore demos</div>
            <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "#b8bfd0" }}>High-performance, beautiful charts for your app</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18, paddingBottom: 8 }}>
          {BARS.map((bar, i) => (
            <div key={i} style={{ display: "flex", width: 44, height: bar.h, borderRadius: 10, background: bar.c }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
