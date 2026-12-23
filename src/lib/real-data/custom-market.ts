import type { Real } from "@/lib/real-data/types";

/**
 * One row per day: the date, the 06:00 UTC reading, the highest and lowest of the day's 24 hourly readings, the 18:00
 * UTC reading, all in °C, and the rain in mm from 06:00 UTC that day to 06:00 UTC the next. It is the order of a price
 * candle: open, high, low, close, then the width.
 */
type Day = readonly [date: string, open: number, high: number, low: number, close: number, rain: number];

interface WeatherCandles {
  /** Where the station stands, for the alt text. */
  place: string;
  days: readonly Day[];
}

/**
 * Real data for CandleVolume, keyed by slug. Only the market builders import it, so it loads with them. KNMI's hourly
 * data for its Rotterdam station (344) gives every value. NOAA's record of the same station's weather reports confirms them.
 */
export const CUSTOM_MARKET = {
  candlevolume: {
    copy: { caption: "Rotterdam's spring days, March and April 2023", source: ["KNMI", "NOAA"], suffix: " °C" },
    data: {
      place: "Rotterdam",
      days: [
        ["2023-03-01", -4.2, 7.1, -5.1, 3.8, 0], ["2023-03-02", 0.3, 7.8, 0.2, 5.3, 0], ["2023-03-03", 2.2, 7.7, 1, 5.8, 0],
        ["2023-03-04", 5.5, 8.2, 2.3, 5, 0.7], ["2023-03-05", 1, 6.5, 0.6, 3, 2.8], ["2023-03-06", 3.3, 6.7, -0.3, 3.8, 7],
        ["2023-03-07", 2.7, 5.6, -1.8, 2.1, 4.3], ["2023-03-08", -0.1, 2.9, -2.3, 0.8, 5.7], ["2023-03-09", 1, 2.7, 0.8, 2.7, 15.3],
        ["2023-03-10", 2.5, 3, 0.9, 1.9, 9.4], ["2023-03-11", -3, 7, -3.2, 3.2, 0.3], ["2023-03-12", 3, 11, 3, 9.7, 4.8],
        ["2023-03-13", 12.5, 14.8, 9.9, 11.4, 6], ["2023-03-14", 7.5, 10.1, 2.3, 3.9, 3.1], ["2023-03-15", 0.7, 8.3, 0.2, 6.6, 0.5],
        ["2023-03-16", 5.8, 13.9, 5.6, 11.4, 0.2], ["2023-03-17", 8.8, 15.2, 8.8, 14.6, 0.3], ["2023-03-18", 8.8, 15.4, 8.7, 13.4, 4.1],
        ["2023-03-19", 7.7, 11.8, 6.8, 7.8, 0], ["2023-03-20", 7.1, 9.6, 6.6, 9.6, 3.2], ["2023-03-21", 9, 12.8, 9, 10.6, 1.4],
        ["2023-03-22", 9.8, 12.2, 9.6, 11.2, 6.2], ["2023-03-23", 11.1, 14.9, 10.9, 13.7, 5.4], ["2023-03-24", 9.8, 13.3, 9.7, 11.2, 0.9],
        ["2023-03-25", 9, 11.5, 8.2, 10, 0.5], ["2023-03-26", 7.7, 9.1, 4.2, 6.7, 8], ["2023-03-27", 1.9, 7.4, -0.8, 5.1, 0.9],
        ["2023-03-28", 1.2, 8.5, -1.2, 7.3, 0.3], ["2023-03-29", 8.2, 14.2, 7.1, 13.6, 0.2], ["2023-03-30", 11.2, 14.1, 10.5, 11.8, 3.9],
        ["2023-03-31", 10.1, 12, 9, 10.2, 15.8], ["2023-04-01", 8.9, 10.2, 7.1, 9.7, 3.1], ["2023-04-02", 4.5, 9.5, 3, 7.6, 0],
        ["2023-04-03", 0.5, 9.9, 0.4, 7.6, 0], ["2023-04-04", 0.3, 10.5, -0.5, 7.6, 0], ["2023-04-05", 1.5, 11.6, 0.2, 8, 0],
        ["2023-04-06", 6.8, 9.5, 5.8, 9.5, 9.1], ["2023-04-07", 8.2, 9.7, 4.7, 8.6, 0], ["2023-04-08", 7.3, 14.8, 5.5, 9.7, 0],
        ["2023-04-09", 8.4, 15.2, 4.8, 13.3, 0], ["2023-04-10", 10.3, 14.3, 8, 11.6, 7.5], ["2023-04-11", 8.4, 12.9, 8, 10.1, 8.6],
        ["2023-04-12", 9, 11.6, 6.7, 9.7, 4.7], ["2023-04-13", 7.9, 11.4, 6.2, 9.5, 0.6], ["2023-04-14", 6.1, 14.2, 4.9, 12.4, 0],
        ["2023-04-15", 6.9, 13.9, 4.3, 8.3, 0.1], ["2023-04-16", 8, 9.7, 7.6, 9, 0], ["2023-04-17", 7.8, 14.8, 7.2, 12.3, 0],
        ["2023-04-18", 6.2, 12.8, 5.8, 12.2, 0], ["2023-04-19", 9.3, 15, 6.8, 11.9, 0], ["2023-04-20", 8.5, 10.5, 5.6, 9.9, 3.8],
        ["2023-04-21", 7.9, 15.8, 6.3, 15, 1.6], ["2023-04-22", 7.3, 13.8, 4.2, 10.8, 2.9], ["2023-04-23", 9.9, 15.8, 9, 11.4, 23.1],
        ["2023-04-24", 8.5, 10.3, 6, 8.4, 1.4], ["2023-04-25", 6.8, 10.3, 2.7, 7.3, 0.2], ["2023-04-26", 4.4, 10.3, 1.9, 7.9, 0],
        ["2023-04-27", 5.4, 12.7, 1.7, 11.3, 0.7], ["2023-04-28", 8.2, 13.2, 8.2, 10.9, 2.4], ["2023-04-29", 9.6, 15.2, 6.1, 11.5, 0],
        ["2023-04-30", 8.9, 17.3, 4.7, 16, 0],
      ],
    },
    note: "Each candle opens at the 06:00 UTC reading and closes at the 18:00 UTC reading at KNMI's Rotterdam station. The wicks reach the day's highest and lowest hourly readings. Rain counts from 06:00 UTC to 06:00 UTC the next day, and a dry day keeps a narrow candle so it still shows.",
    sources: [
      { name: "KNMI: hourly data, Rotterdam station", url: "https://www.daggegevens.knmi.nl/klimatologie/uurgegevens?stns=344&vars=T:RH&start=2023030101&end=2023050124" },
      {
        name: "NOAA NCEI: hourly observations, Rotterdam",
        url: "https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-hourly&stations=06344099999&startDate=2023-03-01T00:00:00&endDate=2023-05-01T23:59:59&dataTypes=TMP,AA1,AA2,AA3&format=json",
      },
      { name: "NOAA NCEI: daily summaries, Rotterdam, 2023", url: "https://www.ncei.noaa.gov/data/global-summary-of-the-day/access/2023/06344099999.csv" },
      { name: "Ogimet: Rotterdam weather reports, 3 March 2023", url: "https://www.ogimet.com/cgi-bin/getsynop?block=06344&begin=202303030000&end=202303030600" },
    ],
  } satisfies Real<WeatherCandles>,
} satisfies Record<string, Real>;
