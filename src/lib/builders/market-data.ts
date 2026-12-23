/*
 * Invented data for the market demos, loaded with them (see `family: "market"`), so none of this is in the main bundle.
 * Only Candlestick Patterns still needs it. The other demos draw real data from src/lib/real-data/.
 */

/** Hand-made open, high, low and close that hold five classic candle patterns. */
export const PATTERN_DAYS: [number, number, number, number][] = [[100,101,97,97.6],[97.6,98,95.4,95.9],[95.9,96.2,93.8,94.2],[94,94.6,90.8,94.4],[94.8,97.2,94.5,96.9],[96.9,98.9,96.5,98.5],[98.4,99.3,97.2,97.5],[97.1,101,96.8,100.6],[100.6,102.8,100.2,102.4],[102.4,104.6,102,104.1],[104.1,106.3,103.8,105.9],[106.6,108.9,104.5,106.7],[106.6,107.1,104.6,104.9],[104.9,105.3,102.9,103.2],[103.2,103.5,100.6,100.9],[100.5,101,99.6,99.9],[100.2,103.6,99.9,103.3],[103.3,105.4,103,105],[105,107.2,104.7,106.8],[106.8,109,106.5,108.6],[108.7,112.6,108.2,108.9],[108.7,109,106,106.3],[106.3,106.6,103.9,104.2]];
