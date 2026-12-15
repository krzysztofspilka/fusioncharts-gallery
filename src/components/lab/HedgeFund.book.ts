export type StrategyId = "els" | "evt" | "mac" | "frv" | "crd" | "qnt";
export type Asset = "Equity" | "Credit" | "Rates" | "FX" | "Commodity" | "Index";
export type Sector =
  | "Technology"
  | "Health care"
  | "Financials"
  | "Industrials"
  | "Consumer"
  | "Energy"
  | "Communication"
  | "Materials"
  | "Index & baskets";
export type Region = "NA" | "EU" | "AS" | "SA" | "AU" | "AF" | "GL";

export interface Strategy {
  id: StrategyId;
  name: string;
  short: string;
  alloc: number;
  alpha: number;
}

export const STRATEGIES: Strategy[] = [
  { id: "els", name: "Equity long/short", short: "Equity L/S", alloc: 0.3, alpha: 0.18 },
  { id: "evt", name: "Event driven", short: "Event", alloc: 0.15, alpha: 0.15 },
  { id: "mac", name: "Global macro", short: "Macro", alloc: 0.15, alpha: 0.12 },
  { id: "frv", name: "Fixed income RV", short: "FI RV", alloc: 0.12, alpha: 0.1 },
  { id: "crd", name: "Credit", short: "Credit", alloc: 0.13, alpha: 0.11 },
  { id: "qnt", name: "Quant systematic", short: "Quant", alloc: 0.15, alpha: 0.17 },
];

export const SECTORS: Sector[] = [
  "Technology",
  "Health care",
  "Financials",
  "Industrials",
  "Consumer",
  "Energy",
  "Communication",
  "Materials",
  "Index & baskets",
];

export const REGIONS: { id: Region; name: string }[] = [
  { id: "NA", name: "North America" },
  { id: "EU", name: "Europe" },
  { id: "AS", name: "Asia" },
  { id: "SA", name: "South America" },
  { id: "AU", name: "Australia" },
  { id: "AF", name: "Africa" },
];

export interface Spec {
  id: string;
  name: string;
  strategy: StrategyId;
  asset: Asset;
  sector: Sector | null;
  region: Region;
  weight: number;
  beta: number;
  dur: number;
  sdur: number;
  fx: number;
  crowd: number;
  idio: number;
  price: number;
  decimals: number;
  days: number;
}

type Row = [string, string, StrategyId, Asset, Sector | null, Region, number, number, number, number, number, number, number, number, number, number];

const ROWS: Row[] = [
  ["NVRA", "Novara Semiconductor", "els", "Equity", "Technology", "NA", 4.2, 1.35, 0, 0, 0, 0.6, 0.0165, 412.5, 2, 1.2],
  ["TERN", "Tern Cloud", "els", "Equity", "Technology", "NA", 3.4, 1.4, 0, 0, 0, 0.8, 0.0195, 228.9, 2, 1.5],
  ["HLXS", "Helix Biosciences", "els", "Equity", "Health care", "NA", 3.6, 0.9, 0, 0, 0, 0.2, 0.01875, 88.2, 2, 2.4],
  ["QRTZ", "Quartz Payments", "els", "Equity", "Financials", "NA", 3.1, 1.1, 0, 0, 0, 0.5, 0.0135, 156.4, 2, 1.1],
  ["MRDN", "Meridian Rail", "els", "Equity", "Industrials", "EU", 2.8, 0.95, 0, 0, 0.2, 0.1, 0.01125, 64.1, 2, 3.2],
  ["SOLV", "Solvane Energy", "els", "Equity", "Energy", "EU", 2.4, 0.8, 0, 0, 0.2, -0.1, 0.01425, 41.75, 2, 2.8],
  ["KORU", "Koru Logistics", "els", "Equity", "Industrials", "AS", 2.2, 1, 0, 0, 0.2, 0, 0.01275, 2315, 0, 4.1],
  ["ALBA", "Alba Brands", "els", "Equity", "Consumer", "EU", 2.6, 0.7, 0, 0, 0.2, 0.2, 0.0105, 112.3, 2, 2.2],
  ["VSTA", "Vista Retail", "els", "Equity", "Consumer", "NA", -3, 1.1, 0, 0, 0, 0.7, 0.018, 34.6, 2, 1.8],
  ["OBRN", "Oberon Software", "els", "Equity", "Technology", "NA", -2.8, 1.5, 0, 0, 0, 0.6, 0.01875, 77.1, 2, 1.6],
  ["GRVL", "Gravel Media", "els", "Equity", "Communication", "NA", -2.4, 1.2, 0, 0, 0, 0.5, 0.0165, 19.85, 2, 2.1],
  ["CNDR", "Condor Air", "els", "Equity", "Industrials", "EU", -2.1, 1.3, 0, 0, 0.2, 0.2, 0.01575, 12.48, 2, 2.6],
  ["BRCK", "Brick Lane Property", "els", "Equity", "Financials", "EU", -1.9, 1, 0, 0, 0.2, 0.1, 0.012, 8.92, 2, 3.4],
  ["SNDA", "Sanda Motors", "els", "Equity", "Consumer", "AS", -2.2, 1.1, 0, 0, 0.2, 0.3, 0.0135, 1482, 0, 2.9],
  ["USIX", "US equity index future", "els", "Index", "Index & baskets", "NA", -7, 1, 0, 0, 0, 0, 0.0008, 4812.5, 1, 0.1],
  ["PNTR", "Pinter Diagnostics (target)", "evt", "Equity", "Health care", "NA", 4, 0.3, 0, 0, 0, 0.3, 0.0042, 47.85, 2, 2],
  ["AXMD", "Axiom Medical (acquirer)", "evt", "Equity", "Health care", "NA", -2.6, 0.9, 0, 0, 0, 0.2, 0.0112, 131.2, 2, 1.4],
  ["FJRD", "Fjord Telecom (target)", "evt", "Equity", "Communication", "EU", 3.5, 0.3, 0, 0, 0.2, 0.3, 0.0042, 23.4, 2, 3],
  ["NRDC", "Nordica Telecom (acquirer)", "evt", "Equity", "Communication", "EU", -2.2, 0.8, 0, 0, 0.2, 0.2, 0.0098, 61.7, 2, 2.2],
  ["BLTN", "Bolton Chemicals (spin-off)", "evt", "Equity", "Materials", "NA", 2.8, 1.1, 0, 0, 0, 0.1, 0.014, 38.6, 2, 3.6],
  ["HKRI", "Hakari Holdings (activist)", "evt", "Equity", "Industrials", "AS", 2.4, 0.9, 0, 0, 0.2, 0, 0.0119, 3870, 0, 4.5],
  ["SVRN", "Severn Bancorp (tender)", "evt", "Equity", "Financials", "NA", 1.5, 0.6, 0, 0, 0, 0, 0.0063, 29.3, 2, 5.5],
  ["MSCL", "Mescal Brands", "evt", "Equity", "Consumer", "SA", -1.5, 1, 0, 0, 0.3, 0.2, 0.0133, 14.2, 2, 4.8],
  ["TY10", "US 10Y note future", "mac", "Rates", null, "NA", 12, 0, 7.5, 0, 0, 0, 0.0004, 110.42, 2, 0.1],
  ["BUND", "Bund future", "mac", "Rates", null, "EU", -7, 0, 8, 0, 0, 0, 0.0006, 131.8, 2, 0.1],
  ["EURUSD", "EUR/USD", "mac", "FX", null, "EU", -10, 0, 0, 0, 1, 0, 0.001, 1.0842, 4, 0.1],
  ["USDJPY", "USD/JPY", "mac", "FX", null, "AS", 6, 0, 0, 0, -1, 0, 0.002, 151.36, 2, 0.1],
  ["GOLD", "Gold", "mac", "Commodity", null, "GL", 4, 0.05, 0, 0, 0.3, 0, 0.009, 2385, 1, 0.2],
  ["BRENT", "Brent crude", "mac", "Commodity", null, "GL", -3, 0.4, 0, 0, 0.2, 0, 0.018, 78.4, 2, 0.2],
  ["JPIX", "Japan index future", "mac", "Index", "Index & baskets", "AS", 4, 0.9, 0, 0, 0, 0, 0.006, 38250, 0, 0.1],
  ["S2S10", "UST 2s10s steepener", "frv", "Rates", null, "NA", 14, 0, -1.2, 0, 0, 0, 0.003, 38.5, 1, 0.3],
  ["SWSP", "10Y swap spread", "frv", "Rates", null, "NA", 12, 0, 0.4, 0, 0, 0, 0.003, -28.6, 1, 0.3],
  ["BOAT", "Bund–OAT spread", "frv", "Rates", null, "EU", 10, 0, 0.3, 0.5, 0, 0, 0.003, 72.4, 1, 0.3],
  ["JGB30", "JGB 30Y future", "frv", "Rates", null, "AS", -2, 0, 18, 0, 0, 0, 0.0015, 96.12, 2, 0.2],
  ["TIPS5", "5Y TIPS breakeven", "frv", "Rates", null, "NA", 8, 0.15, 0.3, 0, 0, 0, 0.003, 2.31, 2, 0.3],
  ["FV05", "US 5Y note future", "frv", "Rates", null, "NA", 10, 0, 4.4, 0, 0, 0, 0.0003, 107.86, 2, 0.1],
  ["TERN31", "Tern Cloud 5.75% 2031", "crd", "Credit", "Technology", "NA", 3.6, 0.1, 1.5, 4.5, 0, 0, 0.004, 101.25, 2, 4],
  ["MRDN30", "Meridian Rail 4.25% 2030", "crd", "Credit", "Industrials", "EU", 3.9, 0.1, 1.5, 4, 0.1, 0, 0.004, 97.4, 2, 5.5],
  ["SOLV29", "Solvane Energy 7.5% 2029", "crd", "Credit", "Energy", "EU", 3.3, 0.2, 1, 3, 0.1, 0, 0.006, 103.8, 2, 6.5],
  ["QRTZ32", "Quartz Payments 6% 2032", "crd", "Credit", "Financials", "NA", 3.6, 0.1, 1.5, 5, 0, 0, 0.004, 99.6, 2, 4.5],
  ["BLTN29", "Bolton Chemicals 6.5% 2029", "crd", "Credit", "Materials", "NA", 3, 0.15, 1.2, 3.5, 0, 0, 0.005, 100.4, 2, 7],
  ["VSTA28", "Vista Retail 9% 2028", "crd", "Credit", "Consumer", "NA", -2.25, 0.4, 0.5, 2.5, 0, 0.4, 0.012, 84.3, 2, 8],
  ["HYCDX", "HY index protection", "crd", "Credit", "Index & baskets", "NA", -2, 0.35, 0, 4, 0, 0, 0.001, 106.9, 2, 0.3],
  ["SAUSL", "Stat-arb US long leg", "qnt", "Index", "Index & baskets", "NA", 22, 1, 0, 0, 0, 0.15, 0.0025, 118.42, 2, 0.5],
  ["SAUSS", "Stat-arb US short leg", "qnt", "Index", "Index & baskets", "NA", -22, 1.02, 0, 0, 0, 0.15, 0.0025, 96.3, 2, 0.5],
  ["SAEUL", "Stat-arb Europe long leg", "qnt", "Index", "Index & baskets", "EU", 14, 0.95, 0, 0, 0.2, 0.12, 0.003, 104.75, 2, 0.8],
  ["SAEUS", "Stat-arb Europe short leg", "qnt", "Index", "Index & baskets", "EU", -14, 0.98, 0, 0, 0.2, 0.12, 0.003, 99.12, 2, 0.8],
  ["MOMF", "Momentum factor basket", "qnt", "Index", "Index & baskets", "NA", 6, 0.1, 0, 0, 0, 0.5, 0.006, 142.6, 2, 0.6],
  ["TRND", "Futures trend program", "qnt", "Commodity", null, "GL", 10, 0.2, 0.5, 0, 0.2, 0, 0.005, 87.35, 2, 0.1],
];

export const BOOK: Spec[] = ROWS.map(([id, name, strategy, asset, sector, region, weight, beta, dur, sdur, fx, crowd, idio, price, decimals, days]) => ({
  id,
  name,
  strategy,
  asset,
  sector,
  region,
  weight: weight / 100,
  beta,
  dur,
  sdur,
  fx,
  crowd,
  idio,
  price,
  decimals,
  days,
}));
