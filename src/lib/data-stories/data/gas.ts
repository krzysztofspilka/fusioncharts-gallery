/**
 * What a gallon of gas costs, in dollars and in minutes of work.
 *
 * United States: the yearly average price of regular gas from the Energy Information Administration, leaded until 1975 and
 * unleaded after it (https://www.eia.gov/totalenergy/data/browser/?tbl=T09.04, and from 1991 its weekly survey,
 * https://fred.stlouisfed.org/series/GASREGW). The pay is the average hourly wage of production and nonsupervisory workers
 * from the Bureau of Labor Statistics (https://fred.stlouisfed.org/series/AHETPI). Both are in the public domain. The
 * bureau's own price survey gives the same minutes to within 0.4 (https://fred.stlouisfed.org/series/APU000074714).
 *
 * Other countries: the price at the pump from the International Energy Agency
 * (https://www.iea.org/data-and-statistics/data-tools/end-use-prices-data-explorer) and the average hourly pay of employees
 * from ILOSTAT (https://ilostat.ilo.org/data/, EAR_EHRA_SEX_CUR_NB), both CC BY 4.0. Checked against the UK's weekly road
 * fuel prices and its survey of hours and earnings, Brazil's ANP and IBGE, India's city prices and labor force survey,
 * Egypt's official prices and CAPMAS, and the price of Pertalite and the pay from BPS in Indonesia.
 */
export const GAS_FROM = 1964;

/** Dollars a gallon, average of each year. 2026 runs to 21 December. */
export const PRICE = [0.3, 0.31, 0.32, 0.33, 0.34, 0.35, 0.36, 0.36, 0.36, 0.39, 0.53, 0.57, 0.61, 0.66, 0.67, 0.9, 1.25, 1.38, 1.3, 1.24, 1.21, 1.2, 0.93, 0.95, 0.95, 1.02, 1.16, 1.1, 1.09, 1.07, 1.07, 1.11, 1.2, 1.2, 1.03, 1.14, 1.48, 1.42, 1.34, 1.56, 1.85, 2.27, 2.57, 2.8, 3.25, 2.35, 2.78, 3.52, 3.62, 3.5, 3.36, 2.43, 2.14, 2.41, 2.72, 2.6, 2.17, 3.01, 3.95, 3.52, 3.3, 3.1, 3.83];
/** Dollars an hour, average of each year. 2026 runs to November. */
export const PAY = [2.53, 2.63, 2.73, 2.85, 3.02, 3.22, 3.4, 3.63, 3.9, 4.14, 4.44, 4.74, 5.06, 5.44, 5.88, 6.34, 6.85, 7.43, 7.86, 8.2, 8.49, 8.73, 8.92, 9.14, 9.44, 9.8, 10.2, 10.51, 10.77, 11.05, 11.33, 11.65, 12.04, 12.5, 13.01, 13.49, 14.01, 14.54, 14.96, 15.36, 15.68, 16.11, 16.74, 17.41, 18.06, 18.61, 19.05, 19.44, 19.72, 20.13, 20.6, 21.03, 21.54, 22.04, 22.7, 23.51, 24.68, 25.91, 27.56, 28.92, 30.12, 31.34, 32.39];
/** Minutes of work a gallon takes: the price over the pay, before rounding. */
export const MINUTES = [7.2, 7.1, 7, 7, 6.7, 6.5, 6.3, 6, 5.6, 5.6, 7.2, 7.2, 7.3, 7.2, 6.8, 8.5, 10.9, 11.1, 9.9, 9.1, 8.6, 8.3, 6.2, 6.2, 6, 6.3, 6.8, 6.3, 6.1, 5.8, 5.7, 5.7, 6, 5.8, 4.8, 5.1, 6.4, 5.9, 5.4, 6.1, 7.1, 8.5, 9.2, 9.6, 10.8, 7.6, 8.8, 10.9, 11, 10.4, 9.8, 6.9, 6, 6.6, 7.2, 6.6, 5.3, 7, 8.6, 7.3, 6.6, 5.9, 7.1];

/** Dollars a gallon and dollars an hour in 2025, and in 2024 for Indonesia. */
export const COUNTRIES: readonly { country: string; price: number; pay: number; minutes: number }[] = [
  { country: "United States", price: 3.1, pay: 31.34, minutes: 5.9 },
  { country: "United Kingdom", price: 6.73, pay: 28.53, minutes: 14.2 },
  { country: "Brazil", price: 4.22, pay: 3.75, minutes: 67.5 },
  { country: "Egypt", price: 1.32, pay: 0.74, minutes: 107.6 },
  { country: "Indonesia", price: 2.39, pay: 1.07, minutes: 133.7 },
  { country: "India", price: 4.43, pay: 1.05, minutes: 252.6 },
];
