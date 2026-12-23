import type { Categorical, Real } from "@/lib/real-data/types";

/** Each team's final position in every season, and the table points that put it there. */
interface Standings {
  categories: readonly string[];
  teams: readonly { name: string; positions: readonly number[]; points: readonly number[] }[];
}

const SIX_NATIONS = [
  { name: "ESPN: Six Nations table, 2026", url: "https://www.espn.com/rugby/table/_/league/180659/season/2026" },
  { name: "ESPN: Six Nations table, 2025", url: "https://www.espn.com/rugby/table/_/league/180659/season/2025" },
  { name: "Wikipedia: 2026 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2026_Six_Nations_Championship" },
  { name: "Wikipedia: 2025 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2025_Six_Nations_Championship" },
];

/**
 * Real data for the creative Line & Area demos, keyed by slug. Only the creative builders import it, so it loads with
 * them. Every number and source comes from `docs/real-world-data/line-combination.md`.
 */
export const LINE_AREA_CREATIVE = {
  "bump-chart": {
    copy: { caption: "Six Nations final positions, 2019–2026", source: ["ESPN", "Wikipedia"], xAxis: "Championship", yAxis: "Final position" },
    data: {
      categories: ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      teams: [
        { name: "England", positions: [2, 1, 5, 3, 4, 3, 2, 5], points: [18, 18, 10, 10, 10, 14, 20, 8] },
        { name: "France", positions: [4, 2, 2, 1, 2, 2, 1, 1], points: [10, 18, 16, 25, 20, 15, 21, 21] },
        { name: "Ireland", positions: [3, 3, 3, 2, 1, 1, 3, 2], points: [14, 14, 15, 21, 27, 20, 19, 19] },
        { name: "Italy", positions: [6, 6, 6, 6, 6, 5, 5, 4], points: [0, 0, 0, 4, 1, 11, 5, 9] },
        { name: "Scotland", positions: [5, 4, 4, 4, 3, 4, 4, 3], points: [9, 14, 15, 10, 15, 12, 11, 16] },
        { name: "Wales", positions: [1, 5, 1, 5, 5, 6, 6, 6], points: [23, 8, 20, 7, 6, 4, 3, 6] },
      ],
    },
    note: "Teams level on points are split by points difference. The 2020 championship finished in October 2020.",
    sources: [
      { name: "ESPN: Six Nations table, 2019", url: "https://www.espn.com/rugby/table/_/league/180659/season/2019" },
      ...SIX_NATIONS,
      { name: "Wikipedia: 2019 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2019_Six_Nations_Championship" },
    ],
  } satisfies Real<Standings>,
  "slope-chart": {
    copy: { caption: "Six Nations table points, 2025 to 2026", source: ["ESPN", "Wikipedia"], xAxis: "Championship", suffix: " pts" },
    data: {
      kind: "categorical",
      categories: ["2025", "2026"],
      series: [
        { name: "France", values: [21, 21] },
        { name: "Ireland", values: [19, 19] },
        { name: "Scotland", values: [11, 16] },
        { name: "Italy", values: [5, 9] },
        { name: "England", values: [20, 8] },
        { name: "Wales", values: [3, 6] },
      ],
    },
    note: "Table points include bonus points, so they aren't simply four for each win. France won both championships.",
    sources: SIX_NATIONS,
  } satisfies Real<Categorical>,
  streamgraph: {
    copy: { caption: "How the periodic table filled up", source: ["PubChem", "Royal Society of Chemistry"], xAxis: "Decade of discovery", category: "Decade" },
    data: {
      kind: "categorical",
      categories: [
        "1730s", "1740s", "1750s", "1760s", "1770s", "1780s", "1790s", "1800s", "1810s", "1820s", "1830s", "1840s", "1850s", "1860s", "1870s",
        "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s",
      ],
      series: [
        { name: "d-block", values: [1, 1, 1, 0, 2, 2, 3, 7, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 2, 1, 3, 3, 0, 0] },
        { name: "p-block", values: [0, 0, 0, 0, 3, 1, 0, 1, 2, 3, 0, 0, 0, 2, 1, 2, 5, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 4, 1] },
        { name: "s-block", values: [0, 0, 0, 1, 0, 0, 2, 5, 1, 0, 0, 0, 0, 3, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] },
        { name: "f-block", values: [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 2, 0, 0, 4, 4, 1, 2, 1, 0, 0, 6, 4, 2, 0, 0, 0, 0, 0] },
      ],
    },
    note: "Each element sits in the decade that at least two of three reference tables agree on. The 14 elements known before the 1730s are left out.",
    sources: [
      { name: "PubChem (NIH): periodic table data", url: "https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV" },
      { name: "Royal Society of Chemistry: Periodic Table", url: "https://periodic-table.rsc.org/" },
      { name: "Wikipedia: Timeline of chemical element discoveries", url: "https://en.wikipedia.org/wiki/Timeline_of_chemical_element_discoveries" },
    ],
  } satisfies Real<Categorical>,
};
