import type { ChartMode } from "@/lib/skins";
import type { Security } from "@/components/dashboards/TradingDesk.data";

export const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

export const COLORS: Record<ChartMode, Record<string, string>> = {
  dark: {
    surface: "#14161d",
    surface2: "#1b1e27",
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
    fed: "#ff5c7a",
    today: "#b9a8ff",
    month: "#6a7186",
    change: "#5b8def",
    e1: "#ff6b9d",
    e2: "#f5a623",
    e3: "#28d9c5",
    vwap: "#f5a623",
    heatLow: "#c43a55",
    heatMid: "#2b3040",
    heatHigh: "#1f8f5f",
    heatText: "#ffffff",
  },
  light: {
    surface: "#ffffff",
    surface2: "#f1f3f8",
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
    fed: "#e0335a",
    today: "#6d4bff",
    month: "#8b93a7",
    change: "#5b8def",
    e1: "#e0336f",
    e2: "#d98a00",
    e3: "#0fa596",
    vwap: "#d98a00",
    heatLow: "#f07a91",
    heatMid: "#d9dde6",
    heatHigh: "#4cc493",
    heatText: "#14161d",
  },
};

/** Text colour classes for rising and falling numbers. They pass contrast checks at 11 px in both themes. */
export const UP = "text-[#0f7a47] dark:text-[#3dd68c]";
export const DOWN = "text-[#bb1f35] dark:text-[#ff5d6c]";
export const dirClass = (v: number) => (v > 0 ? UP : v < 0 ? DOWN : "text-muted");

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

const MINUS = "−";

/** Number formatters are slow to create, so each precision gets one, made on first use. */
const formatters = new Map<number, Intl.NumberFormat>();
function fixed(n: number, digits: number): string {
  let f = formatters.get(digits);
  if (!f) {
    f = new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(digits, f);
  }
  return f.format(n);
}

export const money = (n: number, digits = 2) => `${n < 0 ? MINUS : ""}$${fixed(Math.abs(n), digits)}`;
export const pct = (n: number, sign = true, digits = 1) => {
  const r = Number((n * 100).toFixed(digits));
  return `${r < 0 ? MINUS : sign && r > 0 ? "+" : ""}${Math.abs(r).toFixed(digits)}%`;
};
export const bp = (n: number) => {
  const r = Math.round(n);
  return `${r < 0 ? MINUS : r > 0 ? "+" : ""}${Math.abs(r)} bp`;
};
const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const day = (t: number) => DAY.format(t);
/** A size in an instrument's unit, short: 2.5M, 40K. */
export const units = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? MINUS : "";
  return a >= 1_000_000 ? `${s}${Number((a / 1_000_000).toFixed(2))}M` : a >= 10_000 ? `${s}${Number((a / 1000).toFixed(1))}K` : `${s}${fixed(a, 0)}`;
};

/** An instrument's price: dollars for energy, percent for a yield, a plain rate for a currency. */
export const px = (s: Security, v: number, digits = s.digits) => (s.kind === "price" ? money(v, digits) : s.kind === "yield" ? `${fixed(v, digits)}%` : fixed(v, digits));

/** A change on the day: basis points for a yield, percent for the rest. `change` is already in those units. */
export const move = (s: Security, change: number) => (s.kind === "yield" ? bp(change) : pct(change / 100, true, 2));
