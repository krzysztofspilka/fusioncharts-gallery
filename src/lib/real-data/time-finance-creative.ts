import type { Real } from "@/lib/real-data/types";

/** A starting total split into parts, and each part's change at every step after it. */
export interface PartSteps {
  steps: readonly string[];
  /** Each part's starting value, then its change at each step; the last step is the total they reach. */
  parts: readonly { name: string; values: readonly number[] }[];
}

/**
 * Real data for the Time & Finance group's creative demos, keyed by slug. Only the creative builders import it, so it
 * loads with them. Every number and source comes from `docs/real-world-data/realtime-time-project.md`.
 */
export const TIME_FINANCE_CREATIVE = {
  "stacked-waterfall": {
    copy: { caption: "Wild tigers in India and Nepal, 2010 to 2022", source: ["NTCA", "Kathmandu Post"], yAxis: "Wild tigers" },
    data: {
      steps: ["2010 survey", "2014", "2018", "2022", "2022 survey"],
      parts: [
        { name: "India", values: [1706, 520, 741, 715] },
        { name: "Nepal", values: [121, 77, 37, 120] },
      ],
    } satisfies PartSteps,
    note: "Both countries grew at every survey, and Nepal nearly tripled its tigers. Nepal counts up to a year apart from India, so the steps carry India's years. India's figures are model estimates: 3,682 in 2022, within a range of 3,167 to 3,925.",
    sources: [
      { name: "National Tiger Conservation Authority: tiger monitoring", url: "https://ntca.gov.in/monitoring" },
      { name: "Mongabay: India's tigers up by more than 500 in four years", url: "https://news.mongabay.com/2015/01/indias-tiger-population-up-by-more-than-500-animals-in-four-years/" },
      {
        name: "Mongabay India: improved tiger numbers, 2023",
        url: "https://india.mongabay.com/2023/08/improved-tiger-numbers-come-with-hidden-messages-on-invasives-habitat-connectivity/amp/",
      },
      { name: "Press Information Bureau: tiger numbers, answer to Parliament", url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2076921" },
      { name: "Kathmandu Post: Nepal's tigers reach 355", url: "https://kathmandupost.com/climate-environment/2022/07/30/tigers-return-in-nepal-their-number-now-reaches-355" },
      { name: "IUCN: Nepal's tiger counts", url: "https://iucn.org/node/47474?language=en" },
    ],
  },
} satisfies Record<string, Real>;
