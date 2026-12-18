import type { ChartMode } from "@/lib/skins";

export const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

export const COLORS: Record<ChartMode, Record<string, string>> = {
  dark: {
    surface: "#14161d",
    grid: "#262a35",
    text: "#9098aa",
    strong: "#e8ebf2",
    brand: "#8a6cff",
    track: "#1b1e27",
    scroller: "#353b4a",
    tipBg: "#1b1e27",
    tipBorder: "#353b4a",
    tipText: "#c2c8d6",
    tipHead: "#ffffff",
    bull: "#3dd68c",
    bear: "#ff5c7a",
    sma20: "#f5a623",
    sma50: "#8a6cff",
    band: "#28d9c5",
    volume: "#5b8def",
    earnings: "#8a6cff",
    dividend: "#28d9c5",
  },
  light: {
    surface: "#ffffff",
    grid: "#e7eaf1",
    text: "#5a6175",
    strong: "#14161d",
    brand: "#6d4bff",
    track: "#f1f3f8",
    scroller: "#d5dae4",
    tipBg: "#14161d",
    tipBorder: "#14161d",
    tipText: "#d5dae4",
    tipHead: "#ffffff",
    bull: "#0f9f6e",
    bear: "#e0335a",
    sma20: "#d98a00",
    sma50: "#6d4bff",
    band: "#0fb5a4",
    volume: "#5b8def",
    earnings: "#6d4bff",
    dividend: "#0fb5a4",
  },
};

export const money = (n: number) => `$${n.toFixed(2)}`;
export const pct = (n: number, sign = true) => `${n < 0 ? "−" : sign && n > 0 ? "+" : ""}${Math.abs(n * 100).toFixed(1)}%`;
export const day = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export const shares = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 10_000 ? `${(n / 1000).toFixed(1)}K` : n.toLocaleString("en-US"));
export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";
