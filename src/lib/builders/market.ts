import type { Builder } from "@/lib/builders/shared";
import { withCrosshair } from "@/lib/builders/market-shared";
import { breadthBuilders } from "@/lib/builders/market-breadth";
import { candleBuilders } from "@/lib/builders/market-candles";
import { economyBuilders } from "@/lib/builders/market-economy";
import { flowBuilders } from "@/lib/builders/market-flow";
import { trendBuilders } from "@/lib/builders/market-trend";

/*
 * Stock and trading demos added in part 5, the Market & Economy section and CandleVolume. They load with their page
 * (`family: "market"`), so their data stays out of the main bundle. The Market & Economy demos draw real data from
 * src/lib/real-data/market-*.ts.
 */

const builders: Record<string, Builder> = {
  ...trendBuilders,
  ...flowBuilders,
  ...candleBuilders,
  ...breadthBuilders,
  ...economyBuilders,
};

export const variants: Record<string, Builder> = Object.fromEntries(Object.entries(builders).map(([slug, build]) => [slug, withCrosshair(build)]));
