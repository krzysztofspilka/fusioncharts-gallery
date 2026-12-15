import { rng } from "@/lib/data";

export interface Plan {
  start: number;
  monthly: number;
  years: number;
  stocks: number;
  goal: number;
}

export interface Band {
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

export interface Outcome {
  bands: Band[];
  finals: Float64Array;
  success: number;
  contributed: number;
  mean: number;
  vol: number;
  ms: number;
}

export const PATHS = 1000;

export const ASSETS = {
  stocks: { mean: 0.07, vol: 0.16 },
  bonds: { mean: 0.03, vol: 0.05 },
  correlation: 0.1,
};

export function portfolio(stockShare: number): { mean: number; vol: number } {
  const w = stockShare / 100;
  const { stocks, bonds, correlation } = ASSETS;
  const mean = w * stocks.mean + (1 - w) * bonds.mean;
  const variance =
    (w * stocks.vol) ** 2 + ((1 - w) * bonds.vol) ** 2 + 2 * w * (1 - w) * correlation * stocks.vol * bonds.vol;
  return { mean, vol: Math.sqrt(variance) };
}

function normalSampler(seed: number): () => number {
  const rand = rng(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    const u = 1 - rand();
    const v = rand();
    const radius = Math.sqrt(-2 * Math.log(u));
    spare = radius * Math.sin(2 * Math.PI * v);
    return radius * Math.cos(2 * Math.PI * v);
  };
}

function quantile(sorted: Float64Array, q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.min(sorted.length - 1, lo + 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function bandOf(sorted: Float64Array): Band {
  return {
    p5: quantile(sorted, 0.05),
    p25: quantile(sorted, 0.25),
    p50: quantile(sorted, 0.5),
    p75: quantile(sorted, 0.75),
    p95: quantile(sorted, 0.95),
  };
}

export function simulate(plan: Plan, seed: number): Outcome {
  const startedAt = performance.now();
  const { mean, vol } = portfolio(plan.stocks);
  const logVar = Math.log(1 + (vol * vol) / ((1 + mean) * (1 + mean)));
  const logMean = Math.log(1 + mean) - logVar / 2;
  const logVol = Math.sqrt(logVar);
  const yearly = plan.monthly * 12;
  const normal = normalSampler(seed);

  const balances = new Float64Array(PATHS).fill(plan.start);
  const column = new Float64Array(PATHS);
  const bands: Band[] = [bandOf(column.fill(plan.start))];

  for (let year = 1; year <= plan.years; year += 1) {
    for (let p = 0; p < PATHS; p += 1) {
      const growth = Math.exp(logMean + logVol * normal());
      balances[p] = balances[p] * growth + yearly * Math.sqrt(growth);
    }
    column.set(balances);
    column.sort();
    bands.push(bandOf(column));
  }

  const finals = column.slice();
  let reached = 0;
  for (let p = 0; p < PATHS; p += 1) if (finals[p] >= plan.goal) reached += 1;

  return {
    bands,
    finals,
    success: reached / PATHS,
    contributed: plan.start + yearly * plan.years,
    mean,
    vol,
    ms: performance.now() - startedAt,
  };
}

export function niceStep(raw: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= raw) ?? 10;
  return step * magnitude;
}

export interface Bin {
  from: number;
  to: number;
  share: number;
}

export function histogram(sortedFinals: Float64Array, goal: number, count = 24): { bins: Bin[]; step: number } {
  const top = Math.max(quantile(sortedFinals, 0.99), goal * 1.15);
  const step = niceStep(top / count);
  const bins: Bin[] = Array.from({ length: Math.ceil(top / step) }, (_, i) => ({ from: i * step, to: (i + 1) * step, share: 0 }));
  const last = bins.length - 1;
  for (const value of sortedFinals) {
    const index = Math.min(last, Math.max(0, Math.floor(value / step)));
    bins[index].share += 100 / sortedFinals.length;
  }
  return { bins, step };
}

function trim(fixed: string): string {
  return fixed.replace(/\.?0+$/, "");
}

export function money(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (abs >= 1e7) return `$${trim((value / 1e6).toFixed(1))}M`;
  if (abs >= 1e6) return `$${trim((value / 1e6).toFixed(2))}M`;
  if (abs >= 1e3) return `$${Math.round(value / 1e3)}K`;
  return `$${Math.round(value)}`;
}
