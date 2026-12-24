import type { Builder } from "@/lib/builders/shared";
import { crosshair } from "@/lib/live/crosshair";
import { averageTrueRange, bollingerBands, keltner, priceChannels, trendChannel } from "@/lib/builders/stock/bands";
import { awesome, dashboard, macdChart, rsiChart, stochastic } from "@/lib/builders/stock/oscillators";
import { crossover, fibonacci, ichimoku, movingAverage, supertrend, zigZag } from "@/lib/builders/stock/trend";
import { depthChart, intraday, moneyFlow, onBalanceVolume, orderBook, profile } from "@/lib/builders/stock/volume";
import { candlestickChart, heikin, hollow, logPrice, ohlcChart, weekly } from "@/lib/builders/stock/candles";
import { kagiChart, pnf, renkoChart } from "@/lib/builders/stock/reversal";
import { drawdown, eventsAndLevels, marketMap, monthlyReturns, performance, profitAndLoss, rotation } from "@/lib/builders/stock/performance";

/*
 * Stock and trading demos. Most draw the US dollar in Japanese yen as weekly candles built from the Federal Reserve's
 * daily rates; the few that need volume, intraday prices or an order book draw simulated data and say so. FusionCharts
 * draws indicators but does not calculate them, so each FusionTime demo pairs its calculation in TypeScript with the
 * same steps as the JavaScript the Code tab prints (`code`); a check in the test suite runs that JavaScript and
 * compares its rows with the chart's. Each family of indicators has its own file in `stock/`, its maths next to the
 * JavaScript its Code tab prints, and `stock/shared.ts` holds what they all use.
 */

const builders: Record<string, Builder> = {
  candlestick: candlestickChart,
  "ohlc-chart": ohlcChart,
  "candlestick-with-moving-average": movingAverage,
  kagi: kagiChart,
  "bollinger-bands": bollingerBands,
  "money-flow-chart": moneyFlow,
  rsi: rsiChart,
  macd: macdChart,
  "technical-analysis-dashboard": dashboard,
  "performance-comparison": performance,
  "stock-events-and-levels": eventsAndLevels,
  "intraday-with-vwap": intraday,
  "heikin-ashi": heikin,
  "depth-chart": depthChart,
  "volume-profile": profile,
  "market-map": marketMap,
  "monthly-returns-heat-map": monthlyReturns,
  "moving-average-crossover": crossover,
  "stochastic-oscillator": stochastic,
  "ichimoku-cloud": ichimoku,
  "fibonacci-retracement": fibonacci,
  supertrend,
  "trend-channel": trendChannel,
  "drawdown-chart": drawdown,
  "order-book": orderBook,
  "renko-chart": renkoChart,
  "relative-rotation-graph": rotation,
  "hollow-candlestick": hollow,
  "weekly-data-grouping": weekly,
  "average-true-range": averageTrueRange,
  "on-balance-volume": onBalanceVolume,
  "awesome-oscillator": awesome,
  "keltner-channels": keltner,
  "price-channels": priceChannels,
  "zig-zag": zigZag,
  "cumulative-profit-and-loss": profitAndLoss,
  "logarithmic-price": logPrice,
  "point-and-figure": pnf,
};

/** Every FusionTime stock chart gets a crosshair that follows the pointer. */
const withCrosshair =
  (build: Builder): Builder =>
  (ctx) => {
    const demo = build(ctx);
    return demo.config.type === "timeseries" ? { ...demo, config: { ...demo.config, live: crosshair(ctx) } } : demo;
  };

export const variants: Record<string, Builder> = Object.fromEntries(Object.entries(builders).map(([slug, build]) => [slug, withCrosshair(build)]));
