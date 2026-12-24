/**
 * Real inputs behind Retirement Odds. Written by scripts/retirement-real-data.mjs on 2026-12-23; run it again to
 * refresh. Nothing is fetched at runtime. The Monte Carlo itself stays a model: stock returns are an assumption.
 *
 * - Treasury yields on 2026-12-22: the US Treasury's daily nominal and real (TIPS) par yield curves. Public domain.
 *   On 2026-12-18, the last day both had, the Fed's fitted curves were within 0.2 points at 10 and 20 years.
 * - CPI: the BLS consumer price index for all urban consumers, CPI-U, change on a year earlier. Public domain; the
 *   BLS is its keeper. October 2025 is null: the BLS never published it, after the 2025 lapse in appropriations.
 *   October 2026 is null too, as it has no year-earlier month to compare with.
 * - COLA: the SSA's cost-of-living adjustments, by the January they are first paid. Each matches the rise in the
 *   BLS's CPI-W third-quarter average, which is how the law sets it.
 * - Survival: the SSA's period life table for 2023, as used in the 2026 Trustees Report: the number alive of 100,000
 *   born, by age from 25. Life expectancy at 65 from it, 18.12 for men and 20.66 for women, matches the CDC's
 *   18.2 and 20.7 for 2023 (NCHS Data Brief 521) within 0.1 years.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve" },
  { name: "BLS consumer prices", url: "https://www.bls.gov/cpi/" },
  { name: "SSA COLAs", url: "https://www.ssa.gov/oact/cola/colaseries.html" },
  { name: "SSA life table", url: "https://www.ssa.gov/oact/STATS/table4c6.html" },
] as const;

export const AS_OF = "2026-12-22";

/** Par yields in percent on `AS_OF`. */
export const YIELDS = { nominal10: 5.02, nominal20: 5.44, real10: 2.86, real20: 3.11 } as const;

/** CPI-U, percent change on a year earlier, January 2025 on. */
export const CPI = { first: "2025-01", values: [3,2.8,2.4,2.3,2.4,2.7,2.7,2.9,3,null,2.7,2.7,2.4,2.4,3.3,3.8,4.2,3.5,3.4,3.4,3.7,null,3.7] } as const;

/** Social Security COLAs in percent, by the January they are first paid. */
export const COLA = { 2026: 2.8, 2027: 3.6 } as const;

/** Survivors of 100,000 born, by exact age from `LIVES.from`. */
export const LIVES = {
  from: 25,
  male: [98033,97876,97711,97537,97354,97162,96960,96746,96523,96291,96051,95803,95548,95284,95011,94727,94432,94125,93803,93465,93112,92746,92369,91977,91565,91126,90659,90160,89627,89053,88436,87774,87056,86278,85440,84544,83585,82563,81473,80314,79084,77783,76416,74984,73486,71916,70269,68539,66722,64811,62797,60675,58429,56024,53477,50785,47960,44998,41922,38760,35529,32236,28901,25563,22265,19063,16023,13194,10617,8320,6333,4672,3335,2298,1534,999,633,389,232,133,74,39,20,10,4,2],
  female: [98857,98797,98733,98666,98593,98513,98427,98333,98233,98126,98013,97895,97771,97639,97499,97350,97190,97020,96841,96652,96452,96241,96019,95785,95536,95269,94981,94668,94332,93969,93577,93153,92694,92197,91661,91080,90450,89767,89029,88238,87399,86508,85567,84569,83509,82374,81158,79847,78433,76904,75248,73454,71510,69387,67087,64606,61946,59099,56068,52857,49469,45919,42223,38399,34475,30504,26564,22732,19087,15697,12612,9877,7519,5554,3977,2758,1849,1196,745,446,256,141,73,36,17,7],
} as const;
