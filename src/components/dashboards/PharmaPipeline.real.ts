/**
 * Real figures behind the Pharma R&D Pipeline dashboard. Written by scripts/pharma-pipeline-data.mjs on 2026-12-25; do
 * not edit by hand. The company, its candidates and their trials are simulated on top of them.
 *
 * Sources, all read 2026-12-25:
 * - ClinicalTrials.gov, from the National Library of Medicine, data processed by the registry on 2026-12-22.
 *   https://clinicaltrials.gov/api/v2/studies
 *   Changes made to the data: completed company trials of a medicine whose main results came in from 2021-01-01 to
 *   2025-12-31 are grouped by phase and disease area, and only their medians and quartiles are kept. A phase 1 and 2
 *   trial counts as phase 2, and a phase 2 and 3 trial as phase 3.
 * - The FDA's compilation of new medicines since 1985, and its yearly lists. US Government work, public domain.
 *   https://www.fda.gov/drugs/drug-approvals-and-databases/compilation-cder-new-molecular-entity-nme-drug-and-new-biologic-approvals
 *   Vaccines, gene therapies and blood products are approved by another FDA center and are not in it.
 * - Wong, Siah and Lo, "Estimation of clinical trial success rates and related parameters", Biostatistics 20 (2019),
 *   table 3, all indications, 2005 to 2015. CC BY 4.0. https://academic.oup.com/biostatistics/article/20/2/273/4817524
 * - BIO, Informa Pharma Intelligence and QLS Advisors, "Clinical Development Success Rates and Contributing Factors
 *   2011–2020" (2021), figures 2 and 17b. Plain figures only. https://www.bio.org/clinical-development-success-rates-and-contributing-factors-2011-2020
 *   Its metabolic and endocrine rates are joined here, and its neurology and psychiatry rates, by number of programs.
 * - Check only: Zhou et al., "Dynamic clinical trial success rates for drugs in the 21st century", Nature
 *   Communications 16 (2025), table 1. https://doi.org/10.1038/s41467-025-64552-2
 *
 * Checks:
 * - FDA 2021: 50 in the compilation and 50 on the yearly list, 14 of them biologics.
 * - FDA 2022: 37 in the compilation and 37 on the yearly list, 15 of them biologics.
 * - FDA 2023: 55 in the compilation and 55 on the yearly list, 17 of them biologics.
 * - FDA 2024: 50 in the compilation and 50 on the yearly list, 16 of them biologics.
 * - FDA 2025: 46 in the compilation and 46 on the yearly list, 12 of them biologics.
 * - FDA counts against Zhou et al. 2025: the same total in 14 of 14 years, 2010 to 2023.
 * - Record year 2026: 61 approvals to 2026-12-21, against a high of 59 in any year since 1985.
 * - Phase 2 is the hardest step: in both studies, in all six areas.
 * - Cancer is the least likely to get from phase 3 to approval: in both studies, 35.5% and 43.9%.
 * - Phase 3 to approval, one study against the other: at most 16.7 points apart in any area, tolerance 17. The dashboard shows both.
 * - Cancer trials take about twice as long: 2.2 times the median of the other areas in the registry. Wong et al. report twice as long, from another database.
 */

/** The pages the dashboard names under its charts: where the data comes from and what confirms it. */
export const SOURCES = [
  { name: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/data-api/api" },
  { name: "FDA approvals", url: "https://www.fda.gov/drugs/drug-approvals-and-databases/compilation-cder-new-molecular-entity-nme-drug-and-new-biologic-approvals" },
  { name: "2005–2015 study", url: "https://academic.oup.com/biostatistics/article/20/2/273/4817524" },
  { name: "2011–2020 study", url: "https://www.bio.org/clinical-development-success-rates-and-contributing-factors-2011-2020" },
] as const;

/** The day ClinicalTrials.gov processed the data, which its terms ask to show. */
export const REGISTRY_DATE = "2026-12-22";
/** The day the FDA's 2026 list was current. */
export const APPROVALS_TO = "2026-12-21";

/** 2011 to 2020: percent of programs that moved on from phase 1, phase 2, phase 3 and review. */
export const ODDS_RECENT = {
  onc: [48.8, 24.6, 47.7, 92],
  metab: [48.8, 32.8, 65.4, 86.6],
  inf: [57.8, 38.4, 64, 92.9],
  imm: [55.2, 31.4, 65.3, 94.1],
  neuro: [48.8, 26.8, 53.9, 87.9],
  cv: [50, 21, 55.2, 82.5],
} as const;

/** 2005 to 2015: percent that moved on from phase 1 and phase 2, and from phase 3 all the way to approval. */
export const ODDS_EARLIER = {
  onc: [29.7, 20.3, 35.5],
  metab: [44.6, 34, 51.6],
  inf: [39.8, 34.9, 75.3],
  imm: [39, 25.5, 63.7],
  neuro: [40.7, 30.2, 51.1],
  cv: [39.9, 38.2, 62.2],
} as const;

/** 2011 to 2020: years a program that moved on spent in phase 1, phase 2, phase 3 and review. */
export const PHASE_YEARS = {
  onc: [2.7, 3.7, 3.1, 0.8],
  metab: [1.88, 3.31, 3.52, 1.63],
  inf: [2, 3.5, 3.1, 1.2],
  imm: [2.1, 3.6, 3.2, 1.1],
  neuro: [2.15, 3.63, 3.48, 1.65],
  cv: [2.4, 3.8, 4.2, 1.2],
} as const;

/** Completed company trials in phases 1, 2 and 3: how many, and the quartiles of patients and months to main results. */
export const TYPICAL = {
  onc: [{ trials: 755, patients: [20, 36, 76], months: [18.4, 34.4, 54.3] }, { trials: 749, patients: [36, 69, 130], months: [25.1, 39.3, 58.4] }, { trials: 336, patients: [158, 341, 560], months: [26.7, 39.5, 58.6] }],
  metab: [{ trials: 574, patients: [25, 40, 66], months: [2.9, 7.7, 18.5] }, { trials: 426, patients: [35, 79, 186], months: [11.9, 19.7, 34.5] }, { trials: 367, patients: [132, 278, 543], months: [16.5, 22.6, 33.6] }],
  inf: [{ trials: 464, patients: [26, 45, 93], months: [4.7, 8.9, 17] }, { trials: 482, patients: [60, 130, 296], months: [7.4, 13.5, 22.8] }, { trials: 414, patients: [260, 738, 1746], months: [7.1, 13.8, 25] }],
  imm: [{ trials: 123, patients: [18, 32, 61], months: [5.7, 11.2, 20.1] }, { trials: 128, patients: [37, 82, 181], months: [18.7, 27.3, 38.9] }, { trials: 130, patients: [93, 180, 381], months: [20.2, 30.2, 45.3] }],
  neuro: [{ trials: 383, patients: [16, 32, 59], months: [4.6, 10.4, 19.9] }, { trials: 498, patients: [30, 64, 147], months: [14.1, 23.2, 35.8] }, { trials: 431, patients: [131, 248, 515], months: [19.1, 30.7, 44.6] }],
  cv: [{ trials: 221, patients: [23, 40, 62], months: [2.2, 9.1, 27.5] }, { trials: 209, patients: [29, 65, 159], months: [15.8, 25.1, 39.3] }, { trials: 180, patients: [123, 238, 499], months: [17.2, 26.3, 44] }],
} as const;

/** New medicines the FDA approved: the year, small molecules, biologics. 2026 runs to `APPROVALS_TO`. */
export const APPROVALS = [
  [2010, 13, 8],
  [2011, 24, 6],
  [2012, 32, 7],
  [2013, 25, 2],
  [2014, 30, 11],
  [2015, 32, 13],
  [2016, 14, 8],
  [2017, 34, 12],
  [2018, 42, 17],
  [2019, 38, 10],
  [2020, 40, 13],
  [2021, 36, 14],
  [2022, 22, 15],
  [2023, 38, 17],
  [2024, 34, 16],
  [2025, 34, 12],
  [2026, 48, 13],
] as const;
