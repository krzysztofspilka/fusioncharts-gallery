import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the creative XY & Distribution demos, keyed by slug. Only the lazy creative builders import it, so it
 * loads with them. Every number and source comes from `docs/real-world-data/scroll-pie-xy.md`.
 */

/** Each month as a bell curve: its average over the years, the spread around it, and its coolest and warmest year. */
interface Months {
  months: readonly { name: string; years: number; mean: number; sd: number; coolestYear: number; warmestYear: number }[];
}

/** One row of dots per group, every value its own dot. */
interface Rows {
  rows: readonly { name: string; values: readonly number[] }[];
  /** Fixed limits for the value axis, which runs across the chart. */
  span: { min: number; max: number };
}

/** Measurements of one quantity, each with one standard uncertainty, and the value that combines them all. */
interface Studies {
  studies: readonly { name: string; value: number; uncertainty: number }[];
  combined: { name: string; value: number; uncertainty: number };
  span: { min: number; max: number };
}

export const XY_CREATIVE = {
  "ridgeline-chart": {
    copy: { caption: "Average daily high at Armagh by month, 1974–2003", source: ["Armagh Observatory", "Met Office"], category: "Month", xAxis: "Average daily high", suffix: " °C" },
    data: {
      months: [
        { name: "January", years: 30, mean: 7.1, sd: 1.6, coolestYear: 1985, warmestYear: 2002 },
        { name: "February", years: 30, mean: 7.7, sd: 1.6, coolestYear: 1986, warmestYear: 1998 },
        { name: "March", years: 30, mean: 9.8, sd: 1.3, coolestYear: 1979, warmestYear: 2003 },
        { name: "April", years: 30, mean: 12.3, sd: 1.2, coolestYear: 1986, warmestYear: 2003 },
        { name: "May", years: 30, mean: 15.3, sd: 1.1, coolestYear: 1979, warmestYear: 2001 },
        { name: "June", years: 30, mean: 17.7, sd: 1.2, coolestYear: 1987, warmestYear: 1976 },
        { name: "July", years: 30, mean: 19.6, sd: 1.6, coolestYear: 1988, warmestYear: 1989 },
        { name: "August", years: 30, mean: 19.4, sd: 1.7, coolestYear: 1986, warmestYear: 1995 },
        { name: "September", years: 30, mean: 16.6, sd: 0.9, coolestYear: 1974, warmestYear: 1991 },
        { name: "October", years: 30, mean: 13, sd: 1.2, coolestYear: 1981, warmestYear: 1995 },
        { name: "November", years: 30, mean: 9.7, sd: 1.2, coolestYear: 1977, warmestYear: 1994 },
        { name: "December", years: 30, mean: 7.6, sd: 1.4, coolestYear: 1976, warmestYear: 1988 },
      ],
    },
    note: "Each curve is a bell curve drawn from the month's 30 yearly averages. A narrow curve is a month that changes little from year to year.",
    sources: [
      { name: "Armagh Observatory: calibrated monthly maximum temperature", url: "https://climate.armagh.ac.uk/calibrated/airtemp/TMAXC-MON-C.DAT" },
      { name: "Met Office: historic station data for Armagh", url: "https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/armaghdata.txt" },
      { name: "Armagh Observatory: calibrated air temperature", url: "https://climate.armagh.ac.uk/calibrated/airtemp/index.html" },
    ],
  } satisfies Real<Months>,
  "strip-plot": {
    copy: { caption: "Every women's Olympic 100 m final, 2008–2024", source: ["Olympedia", "ESPN"], category: "Final", xAxis: "Finishing time", suffix: " s" },
    data: {
      rows: [
        { name: "2008", values: [10.78, 10.98, 10.98, 11.03, 11.07, 11.14, 11.19, 11.2] },
        { name: "2012", values: [10.75, 10.78, 10.81, 10.85, 10.89, 10.94, 11, 11.01] },
        { name: "2016", values: [10.71, 10.83, 10.86, 10.86, 10.9, 10.92, 10.94, 11.8] },
        { name: "2020", values: [10.61, 10.74, 10.76, 10.91, 10.97, 10.99, 11.02, 11.12] },
        { name: "2024", values: [10.72, 10.87, 10.92, 10.96, 10.97, 10.99, 11.04, 13.84] },
      ],
      span: { min: 10.5, max: 14 },
    },
    note: "Each dot is one finalist. The 2020 Games were held in 2021, and the far dot in 2024 is a runner who pulled up during the race.",
    sources: [
      { name: "Olympedia: the 2024 final, and the four before it", url: "https://www.olympedia.org/results/2013815" },
      { name: "RunBlogRun: the 2008 final", url: "https://www.runblogrun.com/?p=1605" },
      { name: "Sky Sports: the 2008 final", url: "https://www.skysports.com/olympics/news/4001569/fraser-leads-jamaican-sweep" },
      { name: "ESPN: the 2012 final", url: "https://africa.espn.com/olympics/summer/2012/results/_/event/302/discipline/3" },
      { name: "ESPN: the 2016 final", url: "https://africa.espn.com/olympics/summer/2016/results/_/event/302/discipline/3" },
      { name: "ESPN: the 2020 final, held in 2021", url: "https://africa.espn.com/olympics/summer/2020/results/_/event/302/discipline/3" },
      { name: "Track & Field News: the 2024 final", url: "https://trackandfieldnews.com/?p=134375" },
      { name: "CITIUS MAG: the 2024 final", url: "https://citiusmag.com/articles/julien-alfred-100m-olympic-champion-paris-2024" },
    ],
  } satisfies Real<Rows>,
  "forest-plot": {
    copy: { caption: "Measuring the gravitational constant, G", source: ["original papers", "CODATA"], category: "Measurement", xAxis: "G (× 10⁻¹¹ m³ kg⁻¹ s⁻²)" },
    data: {
      studies: [
        { name: "Univ. of Washington 2000", value: 6.674215, uncertainty: 0.000092 },
        { name: "Univ. of Zurich 2006", value: 6.674252, uncertainty: 0.000124 },
        { name: "LENS cold atoms 2014", value: 6.67191, uncertainty: 0.00099 },
        { name: "HUST time-of-swing 2018", value: 6.674184, uncertainty: 0.000078 },
        { name: "HUST acceleration 2018", value: 6.674484, uncertainty: 0.000077 },
      ],
      combined: { name: "CODATA 2022 value", value: 6.6743, uncertainty: 0.00015 },
      span: { min: 6.67, max: 6.676 },
    },
    note: "Error bars show one standard uncertainty. The measurements disagree by more than their error bars, which is why G is the least precisely known fundamental constant.",
    sources: [
      { name: "Gundlach and Merkowitz (2000), arXiv", url: "https://arxiv.org/abs/gr-qc/0006043" },
      { name: "Schlamminger et al. (2006), arXiv", url: "https://arxiv.org/abs/gr-qc/0609027" },
      { name: "Rosi et al. (2014), arXiv", url: "https://arxiv.org/abs/1412.7954" },
      { name: "Li et al. (2018), Nature", url: "https://ideas.repec.org/a/nat/nature/v560y2018i7720d10.1038_s41586-018-0431-5.html" },
      { name: "CODATA 2018 (NIST): table XXIX", url: "https://physics.nist.gov/cuu/pdf/RevModPhys.93.025010.pdf" },
      { name: "NIST: CODATA 2022 value of G", url: "https://physics.nist.gov/cgi-bin/cuu/Value?bg" },
      { name: "Particle Data Group (2024): physical constants", url: "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-phys-constants.pdf" },
    ],
  } satisfies Real<Studies>,
} satisfies Record<string, Real>;
